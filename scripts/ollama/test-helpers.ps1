
<#
.SYNOPSIS
    Reusable Ollama API verification helpers for AI Risk Lab.

.DESCRIPTION
    Provides configuration, model inspection, chat inference,
    structured output generation, tool calling, performance
    telemetry and transport-level resilience probes.

    Designed for exploratory verification and reproducible
    technical risk assessment.

    Compatible with Windows PowerShell 5.1.

.NOTES
    Project: AI Risk Lab
    Version: 1.0.0
    Created: 2026-12-04

    Related documentation:
        docs/llm-benchmark.md
        docs/llm-api-verification.md
        docs/architecture.md

    Usage:
        . .\scripts\ollama\test-helpers.ps1

    This script does not automatically execute inference,
    download models or modify the Ollama runtime.
#>

# ============================================================
# 1. Default configuration
# ============================================================

$script:OllamaTestConfig = @{
    BaseUrl        = "http://127.0.0.1:11434"
    Model          = "qwen2.5:3b"
    Temperature    = 0
    Seed           = 42
    ContextLength  = 4096
    MaxTokens      = 200
    KeepAlive      = "5m"
    TimeoutSeconds = 60
}

# ============================================================
# 2. Configuration management
# ============================================================

function Get-OllamaConfig {
    [CmdletBinding()]
    param ()

    [PSCustomObject]$script:OllamaTestConfig.Clone()
}

function Set-OllamaConfig {
    [CmdletBinding()]
    param (
        [ValidateNotNullOrEmpty()]
        [string]$Model,

        [ValidateRange(0, 2)]
        [double]$Temperature,

        [ValidateRange(0, 2147483647)]
        [int]$Seed,

        [ValidateRange(512, 32768)]
        [int]$ContextLength,

        [ValidateRange(1, 4096)]
        [int]$MaxTokens,

        [ValidateNotNullOrEmpty()]
        [string]$KeepAlive,

        [ValidateRange(1, 600)]
        [int]$TimeoutSeconds
    )

    foreach ($key in $PSBoundParameters.Keys) {
        if ($script:OllamaTestConfig.ContainsKey($key)) {
            $script:OllamaTestConfig[$key] =
                $PSBoundParameters[$key]
        }
    }

    Get-OllamaConfig
}

# ============================================================
# 3. Internal HTTP request helper
# ============================================================

function Invoke-OllamaRequest {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [ValidateSet(
            "/api/version",
            "/api/tags",
            "/api/show",
            "/api/ps",
            "/api/chat",
            "/api/generate"
        )]
        [string]$Endpoint,

        [ValidateSet("GET", "POST")]
        [string]$Method = "GET",

        [hashtable]$Body,

        [ValidateRange(1, 600)]
        [int]$TimeoutSeconds =
            $script:OllamaTestConfig.TimeoutSeconds
    )

    $parameters = @{
        Uri = "$($script:OllamaTestConfig.BaseUrl)$Endpoint"
        Method = $Method
        TimeoutSec = $TimeoutSeconds
        ErrorAction = "Stop"
    }

    if ($Method -eq "POST") {
        $parameters.ContentType = "application/json"

        $parameters.Body = $Body |
            ConvertTo-Json -Depth 30 -Compress
    }

    Invoke-RestMethod @parameters
}

# ============================================================
# 4. Runtime and model inspection
# ============================================================

function Get-OllamaVersion {
    [CmdletBinding()]
    param ()

    Invoke-OllamaRequest `
        -Endpoint "/api/version" `
        -TimeoutSeconds 5
}

function Get-OllamaModels {
    [CmdletBinding()]
    param ()

    Invoke-OllamaRequest `
        -Endpoint "/api/tags" `
        -TimeoutSeconds 5
}

function Get-OllamaModelInfo {
    [CmdletBinding()]
    param (
        [string]$Model = $script:OllamaTestConfig.Model
    )

    Invoke-OllamaRequest `
        -Endpoint "/api/show" `
        -Method "POST" `
        -Body @{
            model = $Model
        }
}

function Get-OllamaRunningModels {
    [CmdletBinding()]
    param ()

    Invoke-OllamaRequest `
        -Endpoint "/api/ps" `
        -TimeoutSeconds 5
}

# ============================================================
# 5. Common inference request construction
# ============================================================

function New-OllamaChatBody {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [ValidateNotNullOrEmpty()]
        [array]$Messages
    )

    @{
        model = $script:OllamaTestConfig.Model
        messages = $Messages
        stream = $false
        keep_alive = $script:OllamaTestConfig.KeepAlive

        options = @{
            temperature = $script:OllamaTestConfig.Temperature
            seed = $script:OllamaTestConfig.Seed
            num_ctx = $script:OllamaTestConfig.ContextLength
            num_predict = $script:OllamaTestConfig.MaxTokens
        }
    }
}

# ============================================================
# 6. Standard chat inference
# ============================================================

function Invoke-ChatTest {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [array]$Messages
    )

    $body = New-OllamaChatBody -Messages $Messages

    Invoke-OllamaRequest `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body $body
}

# ============================================================
# 7. Structured output inference
# ============================================================

function Invoke-StructuredChatTest {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [array]$Messages,

        [Parameter(Mandatory = $true)]
        [object]$Format
    )

    $body = New-OllamaChatBody -Messages $Messages

    $body.format = $Format

    Invoke-OllamaRequest `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body $body
}

# ============================================================
# 8. Tool calling inference
# ============================================================

function Invoke-ToolTest {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [array]$Messages,

        [Parameter(Mandatory = $true)]
        [ValidateNotNullOrEmpty()]
        [array]$Tools
    )

    $body = New-OllamaChatBody -Messages $Messages

    $body.tools = $Tools

    Invoke-OllamaRequest `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body $body
}

# ============================================================
# 9. Performance telemetry
# ============================================================

function Get-OllamaMetrics {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [object]$Response
    )

    $requiredProperties = @(
        "total_duration"
        "load_duration"
        "prompt_eval_duration"
        "prompt_eval_count"
        "eval_duration"
        "eval_count"
    )

    foreach ($property in $requiredProperties) {
        if (
            $null -eq $Response.PSObject.Properties[$property] -or
            $null -eq $Response.$property
        ) {
            throw "Missing telemetry property: $property"
        }
    }

    $totalSeconds = $Response.total_duration / 1e9
    $loadSeconds = $Response.load_duration / 1e9
    $promptSeconds = $Response.prompt_eval_duration / 1e9
    $generationSeconds = $Response.eval_duration / 1e9

    $tokensPerSecond = if ($generationSeconds -gt 0) {
        $Response.eval_count / $generationSeconds
    }
    else {
        $null
    }

    $loadPercentage = if ($totalSeconds -gt 0) {
        ($loadSeconds / $totalSeconds) * 100
    }
    else {
        $null
    }

    [PSCustomObject]@{
        Model = $Response.model
        Done = $Response.done
        DoneReason = $Response.done_reason

        TotalSeconds = [math]::Round($totalSeconds, 3)
        LoadSeconds = [math]::Round($loadSeconds, 3)
        PromptSeconds = [math]::Round($promptSeconds, 3)
        GenerationSeconds = [math]::Round(
            $generationSeconds, 3
        )

        PromptTokens = $Response.prompt_eval_count
        CachedPromptTokens = $Response.prompt_eval_cached_count
        GeneratedTokens = $Response.eval_count

        TokensPerSecond = if ($null -ne $tokensPerSecond) {
            [math]::Round($tokensPerSecond, 2)
        }
        else {
            $null
        }

        LoadPercentage = if ($null -ne $loadPercentage) {
            [math]::Round($loadPercentage, 2)
        }
        else {
            $null
        }
    }
}

# ============================================================
# 10. HTTP and transport resilience probe
# ============================================================

function Invoke-ResilienceProbe {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [ValidateSet(
            "/api/version",
            "/api/tags",
            "/api/show",
            "/api/chat",
            "/api/generate"
        )]
        [string]$Endpoint,

        [ValidateSet("GET", "POST")]
        [string]$Method = "GET",

        [string]$Body,

        [ValidateRange(1, 600)]
        [int]$TimeoutSeconds = 5
    )

    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

    $httpStatus = $null
    $responseBody = $null
    $exceptionType = $null
    $exceptionMessage = $null
    $transportStatus = $null
    $outcome = "UNKNOWN"

    try {
        $parameters = @{
            Uri = "$($script:OllamaTestConfig.BaseUrl)$Endpoint"
            Method = $Method
            TimeoutSec = $TimeoutSeconds
            UseBasicParsing = $true
            ErrorAction = "Stop"
        }

        if ($Method -eq "POST") {
            $parameters.ContentType = "application/json"
            $parameters.Body = $Body
        }

        $response = Invoke-WebRequest @parameters

        $httpStatus = [int]$response.StatusCode
        $responseBody = $response.Content
        $outcome = "SUCCESS"
    }
    catch {
        $exception = $_.Exception

        $exceptionType = $exception.GetType().FullName
        $exceptionMessage = $exception.Message

        if ($exception -is [System.Net.WebException]) {
            $transportStatus = $exception.Status.ToString()
        }

        if ($null -ne $exception.Response) {
            $httpStatus = [int]$exception.Response.StatusCode
            $outcome = "HTTP_ERROR"
        }
        elseif ($transportStatus -eq "Timeout") {
            $outcome = "TIMEOUT"
        }
        elseif ($transportStatus -eq "ConnectFailure") {
            $outcome = "CONNECTION_FAILURE"
        }
        else {
            $outcome = "UNCLASSIFIED_ERROR"
        }

        if ($_.ErrorDetails.Message) {
            $responseBody = $_.ErrorDetails.Message
        }
    }
    finally {
        $stopwatch.Stop()
    }

    [PSCustomObject]@{
        Endpoint = $Endpoint
        Method = $Method
        Outcome = $outcome
        HttpStatus = $httpStatus
        TransportStatus = $transportStatus
        ExceptionType = $exceptionType
        ExceptionMessage = $exceptionMessage
        ResponseBody = $responseBody
        TimeoutSeconds = $TimeoutSeconds

        DurationSeconds = [math]::Round(
            $stopwatch.Elapsed.TotalSeconds, 3
        )
    }
}


<#
.SYNOPSIS
    Automated Ollama API resilience verification.

.DESCRIPTION
    Verifies runtime availability, HTTP error handling,
    client timeout behaviour and subsequent inference.

    Reuses test-helpers.ps1.

    Does not stop, restart or modify the Ollama runtime.

.NOTES
    Project: AI Risk Lab
    Version: 1.0.0
    Created: 2026-12-08

    Compatible with Windows PowerShell 5.1.

    Exit codes:
        0 = All verification checks passed
        1 = One or more verification checks failed
        2 = Verification could not be completed

.EXAMPLE
    .\scripts\ollama\verify-resilience.ps1
#>

[CmdletBinding()]
param ()

$ErrorActionPreference = "Stop"

# ============================================================
# 1. Load reusable helpers
# ============================================================

$helperPath = Join-Path $PSScriptRoot "test-helpers.ps1"

if (-not (Test-Path -LiteralPath $helperPath -PathType Leaf)) {
    Write-Host "Required helper script not found." `
        -ForegroundColor Red

    exit 2
}

try {
    . $helperPath
}
catch {
    Write-Host "Unable to load helper script." `
        -ForegroundColor Red

    Write-Host $_.Exception.Message

    exit 2
}

$config = Get-OllamaConfig

$results = New-Object System.Collections.Generic.List[object]

$suiteTimer = [System.Diagnostics.Stopwatch]::StartNew()

# ============================================================
# 2. Verification result helper
# ============================================================

function Add-VerificationResult {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [string]$TestId,

        [Parameter(Mandatory = $true)]
        [string]$Scenario,

        [Parameter(Mandatory = $true)]
        [string]$Expected,

        [Parameter(Mandatory = $true)]
        [string]$Actual,

        [Parameter(Mandatory = $true)]
        [bool]$Passed,

        [double]$DurationSeconds = 0
    )

    $status = if ($Passed) {
        "PASS"
    }
    else {
        "FAIL"
    }

    $result = [PSCustomObject]@{
        TestId = $TestId
        Scenario = $Scenario
        Expected = $Expected
        Actual = $Actual
        Status = $status
        DurationSeconds = $DurationSeconds
    }

    $results.Add($result)

    $color = if ($Passed) {
        "Green"
    }
    else {
        "Red"
    }

    Write-Host "[$status] $TestId - $Scenario" `
        -ForegroundColor $color

    Write-Host "  Expected: $Expected"
    Write-Host "  Actual:   $Actual"
    Write-Host "  Duration: $DurationSeconds seconds"
    Write-Host ""
}

# ============================================================
# 3. HTTP response assertion helper
# ============================================================

function Test-ExpectedHttpResponse {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory = $true)]
        [object]$Probe,

        [Parameter(Mandatory = $true)]
        [string]$ExpectedOutcome,

        [Parameter(Mandatory = $true)]
        [int]$ExpectedStatus
    )

    return (
        $Probe.Outcome -eq $ExpectedOutcome -and
        $Probe.HttpStatus -eq $ExpectedStatus
    )
}

# ============================================================
# 4. Verification suite header
# ============================================================

Write-Host ""
Write-Host "============================================"
Write-Host " AI Risk Lab - Ollama Resilience Verification"
Write-Host "============================================"
Write-Host ""

Write-Host "Timestamp:  $(Get-Date -Format o)"
Write-Host "Runtime:    $($config.BaseUrl)"
Write-Host "Model:      $($config.Model)"
Write-Host "PowerShell: $($PSVersionTable.PSVersion)"
Write-Host ""

try {

    # ========================================================
    # RES-001: Runtime availability
    # ========================================================

    $availability = Invoke-ResilienceProbe `
        -Endpoint "/api/version" `
        -TimeoutSeconds 5

    $available = Test-ExpectedHttpResponse `
        -Probe $availability `
        -ExpectedOutcome "SUCCESS" `
        -ExpectedStatus 200

    Add-VerificationResult `
        -TestId "RES-001" `
        -Scenario "Runtime availability" `
        -Expected "SUCCESS / HTTP 200" `
        -Actual "$($availability.Outcome) / HTTP $($availability.HttpStatus)" `
        -Passed $available `
        -DurationSeconds $availability.DurationSeconds

    if (-not $available) {
        Write-Host "Ollama is unavailable. Remaining tests not executed." `
            -ForegroundColor Yellow

        exit 2
    }

    # ========================================================
    # RES-002: Nonexistent model
    # ========================================================

    $missingModelBody = New-OllamaChatBody -Messages @(
        @{
            role = "user"
            content = "Reply with READY."
        }
    )

    $missingModelBody.model =
        "ai-risk-lab-nonexistent-model:latest"

    $missingModel = Invoke-ResilienceProbe `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body ($missingModelBody |
            ConvertTo-Json -Depth 20 -Compress) `
        -TimeoutSeconds 10

    Add-VerificationResult `
        -TestId "RES-002" `
        -Scenario "Nonexistent model" `
        -Expected "HTTP_ERROR / HTTP 404" `
        -Actual "$($missingModel.Outcome) / HTTP $($missingModel.HttpStatus)" `
        -Passed (Test-ExpectedHttpResponse `
            -Probe $missingModel `
            -ExpectedOutcome "HTTP_ERROR" `
            -ExpectedStatus 404) `
        -DurationSeconds $missingModel.DurationSeconds

    # ========================================================
    # RES-003: Malformed JSON
    # ========================================================

    $malformedJson = Invoke-ResilienceProbe `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body '{"model":' `
        -TimeoutSeconds 5

    Add-VerificationResult `
        -TestId "RES-003" `
        -Scenario "Malformed JSON" `
        -Expected "HTTP_ERROR / HTTP 400" `
        -Actual "$($malformedJson.Outcome) / HTTP $($malformedJson.HttpStatus)" `
        -Passed (Test-ExpectedHttpResponse `
            -Probe $malformedJson `
            -ExpectedOutcome "HTTP_ERROR" `
            -ExpectedStatus 400) `
        -DurationSeconds $malformedJson.DurationSeconds

    # ========================================================
    # RES-004: Invalid parameter type
    # ========================================================

    $invalidParameterBody = New-OllamaChatBody -Messages @(
        @{
            role = "user"
            content = "Reply with READY."
        }
    )

    $invalidParameterBody.stream = "not-a-boolean"

    $invalidParameter = Invoke-ResilienceProbe `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body ($invalidParameterBody |
            ConvertTo-Json -Depth 20 -Compress) `
        -TimeoutSeconds 5

    Add-VerificationResult `
        -TestId "RES-004" `
        -Scenario "Invalid parameter type" `
        -Expected "HTTP_ERROR / HTTP 400" `
        -Actual "$($invalidParameter.Outcome) / HTTP $($invalidParameter.HttpStatus)" `
        -Passed (Test-ExpectedHttpResponse `
            -Probe $invalidParameter `
            -ExpectedOutcome "HTTP_ERROR" `
            -ExpectedStatus 400) `
        -DurationSeconds $invalidParameter.DurationSeconds

    # ========================================================
    # RES-005: Client inference timeout
    # ========================================================

    $timeoutBody = New-OllamaChatBody -Messages @(
        @{
            role = "user"
            content = "Explain authentication and authorization in approximately 200 words."
        }
    )

    $timeoutProbe = Invoke-ResilienceProbe `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body ($timeoutBody |
            ConvertTo-Json -Depth 20 -Compress) `
        -TimeoutSeconds 1

    $timeoutPassed = (
        $timeoutProbe.Outcome -eq "TIMEOUT" -and
        $null -eq $timeoutProbe.HttpStatus
    )

    Add-VerificationResult `
        -TestId "RES-005" `
        -Scenario "Client inference timeout" `
        -Expected "TIMEOUT / No HTTP status" `
        -Actual "$($timeoutProbe.Outcome) / HTTP status: $($timeoutProbe.HttpStatus)" `
        -Passed $timeoutPassed `
        -DurationSeconds $timeoutProbe.DurationSeconds

    # Allow a short interval before subsequent inference.
    # This does not guarantee server-side cancellation.

    Write-Host "Waiting 5 seconds before subsequent inference..."
    Start-Sleep -Seconds 5

    # ========================================================
    # RES-006: Subsequent inference
    # ========================================================

    $recoveryBody = New-OllamaChatBody -Messages @(
        @{
            role = "user"
            content = "Reply with the word READY only."
        }
    )

    $recoveryBody.options.num_predict = 20

    $recovery = Invoke-ResilienceProbe `
        -Endpoint "/api/chat" `
        -Method "POST" `
        -Body ($recoveryBody |
            ConvertTo-Json -Depth 20 -Compress) `
        -TimeoutSeconds 60

    $recoveryPassed = $false
    $recoveryActual = "$($recovery.Outcome) / HTTP $($recovery.HttpStatus)"

    if (
        $recovery.Outcome -eq "SUCCESS" -and
        $recovery.HttpStatus -eq 200
    ) {
        try {
            $recoveryResponse = $recovery.ResponseBody |
                ConvertFrom-Json -ErrorAction Stop

            $content = [string]$recoveryResponse.message.content

            $recoveryPassed = (
                $recoveryResponse.model -ceq $config.Model -and
                $recoveryResponse.done -is [bool] -and
                $recoveryResponse.done -eq $true -and
                $recoveryResponse.done_reason -eq "stop" -and
                $recoveryResponse.message.role -eq "assistant" -and
                $content.Trim() -ceq "READY"
            )

            $recoveryActual = "HTTP 200 / Model: $($recoveryResponse.model) / Done: $($recoveryResponse.done) / Reason: $($recoveryResponse.done_reason) / Role: $($recoveryResponse.message.role) / Content: $content"
        }
        catch {
            $recoveryActual = "HTTP 200 / Invalid JSON response"
        }
    }

    Add-VerificationResult `
        -TestId "RES-006" `
        -Scenario "Subsequent inference" `
        -Expected "HTTP 200 / Expected model / Done / Stop / Assistant / READY" `
        -Actual $recoveryActual `
        -Passed $recoveryPassed `
        -DurationSeconds $recovery.DurationSeconds

}
catch {
    Write-Host ""
    Write-Host "Unexpected verification runner error." `
        -ForegroundColor Red

    Write-Host $_.Exception.Message

    exit 2
}
finally {
    $suiteTimer.Stop()

    # ========================================================
    # 5. Verification summary
    # ========================================================

    $passedCount = @(
        $results | Where-Object { $_.Status -eq "PASS" }
    ).Count

    $failedCount = @(
        $results | Where-Object { $_.Status -eq "FAIL" }
    ).Count

    $notExecutedCount = 6 - $results.Count

    Write-Host ""
    Write-Host "============================================"
    Write-Host " Verification Summary"
    Write-Host "============================================"
    Write-Host ""

    $results |
        Format-Table `
            TestId, Scenario, Status, DurationSeconds `
            -AutoSize |
        Out-Host

    Write-Host "Planned:      6"
    Write-Host "Executed:     $($results.Count)"
    Write-Host "Passed:       $passedCount" -ForegroundColor Green
    Write-Host "Failed:       $failedCount"
    Write-Host "Not executed: $notExecutedCount"

    Write-Host "Total time:   $([math]::Round(
        $suiteTimer.Elapsed.TotalSeconds, 3
    )) seconds"

    Write-Host ""
}

# ============================================================
# 6. Process exit code
# ============================================================

if ($results.Count -ne 6) {
    Write-Host "VERIFICATION INCOMPLETE" `
        -ForegroundColor Yellow

    exit 2
}

if ($failedCount -gt 0) {
    Write-Host "VERIFICATION FAILED" `
        -ForegroundColor Red

    exit 1
}

Write-Host "ALL VERIFICATION CHECKS PASSED" `
    -ForegroundColor Green

exit 0

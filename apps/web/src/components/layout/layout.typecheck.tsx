import { Container, Grid, GridItem } from "./index";

export function verifyLayoutContracts() {
  const validContainer = <Container fluid />;

  const validGrid = <Grid gap="compact" />;

  const validItem = <GridItem span={12} sm={6} md={4} lg={3} xl={2} xxl={1} />;

  // @ts-expect-error Column spans cannot exceed 12.
  const invalidMaximum = <GridItem span={13} />;

  // @ts-expect-error Column spans cannot be zero.
  const invalidZero = <GridItem span={0} />;

  // @ts-expect-error Column spans cannot be negative.
  const invalidNegative = <GridItem span={-1} />;

  // @ts-expect-error Column spans must be integers.
  const invalidFraction = <GridItem span={4.5} />;

  // @ts-expect-error Responsive spans use the same contract.
  const invalidResponsive = <GridItem lg={15} />;

  // @ts-expect-error Unsupported gutter variant.
  const invalidGap = <Grid gap="large" />;

  // @ts-expect-error Fluid must be a boolean.
  const invalidFluid = <Container fluid="yes" />;

  return [
    validContainer,
    validGrid,
    validItem,
    invalidMaximum,
    invalidZero,
    invalidNegative,
    invalidFraction,
    invalidResponsive,
    invalidGap,
    invalidFluid,
  ];
}

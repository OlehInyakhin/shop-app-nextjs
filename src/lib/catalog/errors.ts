/**
 * GraphQL errors come back in the result instead of throwing. Treat them as
 * failures so a broken query never renders as an empty page or a false 404.
 */
export function assertNoGraphQLErrors(
  operation: string,
  errors: ReadonlyArray<{ message: string }> | undefined,
) {
  if (errors?.length) {
    throw new Error(
      `Storefront API ${operation} failed: ${errors.map((e) => e.message).join("; ")}`,
    );
  }
}

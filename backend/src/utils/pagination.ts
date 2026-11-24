export type PaginationResult =
  | {
      success: true;
      data: {
        page: number;
        limit: number;
        skip: number;
      };
    }
  | {
      success: false;
      message: string;
    };

export const pagination = (
  page: number = 1,
  limit: number = 10,
): PaginationResult => {
  if (
    typeof page !== "number" ||
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isFinite(page)
  ) {
    return {
      success: false,
      message: "Page must be a positive integer.",
    };
  }

  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Number.isFinite(limit)
  ) {
    return {
      success: false,
      message: "Limit must be a positive integer.",
    };
  }

  const maxLimit = Math.min(10, limit);
  const skip = (page - 1) * maxLimit;

  return { success: true, data: { page, limit: maxLimit, skip } };
};

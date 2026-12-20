import { Pagination } from "@heroui/react";
import type { ReactNode } from "react";
import { LuChevronsLeft, LuChevronsRight } from "react-icons/lu";

import { pageOf } from "../../features/paging/paging.js";

/** Where a page of rows sits among all of them, and the way to the others. Pure. */
export function Pager({
  total,
  skip,
  pageSize,
  onPage,
}: {
  readonly total: number;
  readonly skip: number;
  readonly pageSize: number;
  readonly onPage: (skip: number) => void;
}): ReactNode {
  const page = pageOf(total, skip, pageSize);
  return (
    <Pagination size="sm" className="flex w-full flex-wrap items-center gap-3">
      <Pagination.Summary className="text-[12.5px] text-(--erk-muted)">
        {page.summary}
      </Pagination.Summary>
      <Pagination.Content className="ml-auto">
        <Pagination.Item>
          <Pagination.Link
            isDisabled={!page.hasPrevious}
            aria-label="First page"
            onPress={() => {
              onPage(0);
            }}
          >
            <LuChevronsLeft aria-hidden="true" />
          </Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Previous
            isDisabled={!page.hasPrevious}
            onPress={() => {
              onPage(page.previous);
            }}
          >
            Previous
          </Pagination.Previous>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Next
            isDisabled={!page.hasNext}
            onPress={() => {
              onPage(page.next);
            }}
          >
            Next
          </Pagination.Next>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link
            isDisabled={!page.hasNext}
            aria-label="Last page"
            onPress={() => {
              onPage(page.last);
            }}
          >
            <LuChevronsRight aria-hidden="true" />
          </Pagination.Link>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
}

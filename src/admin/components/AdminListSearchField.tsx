import React from "react";

/** Toolbar row: search grows on md+, actions stay end-aligned. */
export const ADMIN_LIST_TOOLBAR_ROW_CLASS =
  "flex flex-col gap-3 md:flex-row md:items-center md:gap-4";

/** Trailing filters and desktop primary buttons. */
export const ADMIN_LIST_TOOLBAR_ACTIONS_CLASS =
  "flex w-full shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-end md:w-auto";

/** Gray chevron for toolbar selects (sits inside padding, not on the border). */
const SELECT_CHEVRON_BG =
  "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22%236b7280%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%2F%3E%3C%2Fsvg%3E')]";

/**
 * Toolbar filter selects: custom chevron + right padding so the arrow stays inside the box.
 */
export const ADMIN_LIST_SELECT_CLASS = [
  "box-border min-h-touch min-w-0 w-full appearance-none rounded-lg border border-gray-300 bg-white bg-[length:1.25rem] bg-[position:right_0.625rem_center] bg-no-repeat py-2 pl-3 pr-10 text-base focus:border-transparent focus:ring-2 focus:ring-[#7D78A3] sm:w-auto md:min-h-0 md:text-sm",
  SELECT_CHEVRON_BG,
].join(" ");

const SEARCH_WRAP_CLASS = "relative min-w-0 w-full md:flex-1";

const SEARCH_INPUT_CLASS =
  "w-full min-h-touch rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-base focus:border-transparent focus:ring-2 focus:ring-[#7D78A3] md:min-h-0 md:text-sm";

interface AdminListSearchFieldProps {
  placeholder: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Full-width admin list search on phones; flex-1 on md+ so typed text stays visible.
 */
export const AdminListSearchField: React.FC<AdminListSearchFieldProps> = ({
  placeholder,
  value,
  onChange,
}) => (
  <div className={SEARCH_WRAP_CLASS}>
    <input
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className={SEARCH_INPUT_CLASS}
    />
    <svg
      className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  </div>
);
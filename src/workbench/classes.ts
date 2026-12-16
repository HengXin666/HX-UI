// Class strings shared by workbench controls; plain module so the aggregate entry can re-export it

/** 28px square ghost button of the header: transparent 1px border, focus ring like every workbench control */
export const wbIconButton =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--wb-radius-md)] border border-transparent text-muted-foreground outline-none transition-[color,background-color,border-color,box-shadow] duration-[var(--wb-dur-fast)] hover:bg-wb-surface-hover hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** 24px variant for column and section headers */
export const wbIconButtonSm = wbIconButton.replace("size-7", "size-6");

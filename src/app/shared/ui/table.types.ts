/** Column / action descriptors for DataTableComponent (one table for every list, 02 §5.6). */
import type { LucideIcon } from '@lucide/angular';

export type CellValue = string | number | null | undefined;

export interface TableColumn<T> {
  readonly key: string;
  readonly header: string;
  /** Plain text value (default renderer). */
  readonly cell?: (row: T) => CellValue;
  /** Status enum value → StatusBadge. */
  readonly badge?: (row: T) => string;
  /** List of short values → chips. */
  readonly chips?: (row: T) => readonly string[];
  /** Router link for the text value. */
  readonly link?: (row: T) => string;
  /** First visible column becomes the card title on phones unless another is marked primary. */
  readonly primary?: boolean;
  readonly align?: 'start' | 'end';
  /** Show an initials avatar before the text (people columns). */
  readonly avatar?: boolean;
}

export interface RowAction<T> {
  readonly id: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly visible?: (row: T) => boolean;
  readonly danger?: boolean;
}

export interface RowActionEvent<T> {
  readonly id: string;
  readonly row: T;
}

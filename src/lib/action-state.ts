/** What a server action reports back to its form. */
export interface ActionState {
  error?: string;
  message?: string;
  /** Submitted values, returned on failure so nothing typed is lost. */
  values?: Record<string, string>;
  /** A value to show once for copying, such as an invitation link. */
  link?: string;
}

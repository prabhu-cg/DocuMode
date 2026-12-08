/** What a server action reports back to its form. */
export interface ActionState {
  error?: string;
  message?: string;
  /** A value to show once for copying, such as an invitation link. */
  link?: string;
}

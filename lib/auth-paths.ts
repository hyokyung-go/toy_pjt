// Where sign-in and sign-up land when no safe `next` path is given.
// The root `/` is reserved for the owner's work screen (see
// docs/decisions/public-resume-url.md); until that exists, settings is the
// only signed-in destination.
export const AFTER_AUTH_PATH = '/settings'

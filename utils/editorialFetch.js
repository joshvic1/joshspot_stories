export async function editorialFetch(path, options) {
  const response = await fetch(`/api/editorial/${path}`, options);
  if (response.status === 401) {
    const next = window.location.pathname + window.location.search;
    window.location.assign(`/admin/login?next=${encodeURIComponent(next)}`);
    throw new Error("Your session expired. Sign in to continue.");
  }
  return response;
}

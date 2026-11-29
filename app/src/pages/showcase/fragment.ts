// GET /showcase/fragment — an HTML fragment, for the swap demo.
//
// This is the useful part of HTMX with none of the dependency: the server returns
// markup, the page puts it in the DOM. Twelve lines, and it works with the platform.
export const prerender = false;

export const GET = () => {
  const now = new Date().toISOString().slice(11, 19);
  return new Response(
    `<p><b>Fetched at ${now} UTC.</b> This markup came from an Astro endpoint, not from a client-side template.</p>
     <p style="color:#666;font-size:13px">Ask again and the time changes.</p>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
};

export default {
  async scheduled(controller, env, ctx) {
    console.log("Cron trigger started. Calling dlsitenotice via Service Binding...");
    const res = await env.DLSITE_NOTICE.fetch("https://internal.local/?send=1");
    const body = await res.text();

    if (!res.ok) {
      console.error(`dlsitenotice call failed: HTTP ${res.status} - ${body}`);
      throw new Error(`dlsitenotice call failed: HTTP ${res.status} - ${body}`);
    }

    console.log(`dlsitenotice call succeeded: HTTP ${res.status} - ${body}`);
  },
};

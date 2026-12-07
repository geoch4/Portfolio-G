import App from "@/components/App";
import { getContent } from "@/lib/server/content";
import { publicFlags } from "@/lib/server/settings";

// Static and fast. Saving in admin refreshes it at once; this is the safety net.
export const revalidate = 300;

export default async function Page() {
  const [content, flags] = await Promise.all([getContent(), publicFlags()]);
  return <App content={content} flags={flags} />;
}

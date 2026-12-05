import { redirect } from "next/navigation";

/** Roland's school-health UX is the primary surface; capital desk lives at /desk. */
export default function Page() {
  redirect("/prototype/index.html");
}

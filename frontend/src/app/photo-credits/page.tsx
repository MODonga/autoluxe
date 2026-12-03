import type { Metadata } from "next";
import credits from "@/lib/photo-credits.json";

export const metadata: Metadata = { title: "Photo credits" };

export default function PhotoCredits() {
  const rows = Object.entries(credits as Record<string, { title: string; page: string; license: string; author: string }>).sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Photo credits</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Vehicle photos come from Wikimedia Commons and are used under their Creative Commons or public-domain licences. Each photo shows a real example of the model, not the exact car in the listing, so colour, trim and model year can differ.
      </p>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="py-2 pr-4">Model</th><th className="pr-4">Author</th><th className="pr-4">Licence</th><th>Source</th></tr></thead>
          <tbody>
            {rows.map(([k, c]) => (
              <tr key={k} className="border-t border-line align-top">
                <td className="py-2 pr-4">{k.replace(/-/g, " ")}</td>
                <td className="pr-4">{c.author}</td>
                <td className="pr-4">{c.license}</td>
                <td><a className="text-accent underline" href={c.page} target="_blank" rel="noopener noreferrer">Commons page</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

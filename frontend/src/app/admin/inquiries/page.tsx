import { api } from "@/lib/session";

type Inq = { id: number; name: string; email: string; message: string; status: string; created_at: string; car?: { model: string; year: number } | null };

export default async function AdminInquiries() {
  const { data } = await api<{ data: Inq[] }>("/admin/inquiries");
  return (
    <div><h1 className="font-display text-2xl font-bold">Inquiries</h1>
      <ul className="mt-6 space-y-3">{data.map((i) => (
        <li key={i.id} className="card p-5"><div className="flex justify-between text-sm"><b>{i.name}</b><span className="text-muted">{i.status}</span></div>
          <p className="text-xs text-muted">{i.email}{i.car ? ` · ${i.car.year} ${i.car.model}` : ""}</p>
          {/* React escapes text: stored XSS in user-submitted messages is neutralised */}
          <p className="mt-2 whitespace-pre-wrap text-sm">{i.message}</p></li>))}
        {data.length === 0 && <li className="text-muted">No inquiries.</li>}</ul></div>
  );
}

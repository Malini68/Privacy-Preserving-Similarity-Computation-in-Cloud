import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { Inbox } from "lucide-react";
import { api } from "../api.js";
import RequestCard from "../components/RequestCard.jsx";
import Spinner from "../components/Spinner.jsx";

export default function RequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getIncomingRequests();
      setRequests(data.requests || []);
    } catch {
      setRequests([]);
      // toast.error("Could not load requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAccept(id) {
    setBusyId(id);
    try {
      await api.respondToRequest(id, "accept");
      toast.success("Accepted — you are now connected");
      setRequests((r) => r.filter((x) => x.id !== id));
    } catch (e) {
      toast.error(e.message || "Failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id) {
    setBusyId(id);
    try {
      await api.respondToRequest(id, "reject");
      toast.success("Request rejected");
      setRequests((r) => r.filter((x) => x.id !== id));
    } catch (e) {
      toast.error(e.message || "Failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="!h-8 !w-8 !border-primary-200 !border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          <span className="mr-2 inline-flex align-middle" aria-hidden>
            📩
          </span>
          Requests
        </h1>
        <p className="mt-1 text-slate-600">Incoming connection requests</p>
      </div>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center shadow-sm">
          <Inbox className="h-12 w-12 text-slate-300" />
          <p className="mt-4 font-medium text-slate-600">No requests yet</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            When someone sends you a connection request, it will appear here.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {requests.map((req) => (
            <li key={req.id}>
              <RequestCard
                request={req}
                busy={busyId === req.id}
                onAccept={handleAccept}
                onReject={handleReject}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

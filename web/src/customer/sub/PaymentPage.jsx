// SUB-S04 / FIN-S01 Payment status (SUB-T-17, FIN-WF-01 step 4): after the gateway page, wait for
// the gateway's confirmation. The app never reports success itself (FIN-SEC-02); it polls.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatRupees } from '../../shared/format.js';

export function PaymentPage() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let stop = false;
    let timer;
    const poll = async () => {
      try {
        const r = await api.get(`/payments/${id}`);
        if (stop) return;
        setP(r);
        if (r.status === 'CREATED') timer = setTimeout(poll, 2000);
      } catch (e) {
        setError(e.message);
      }
    };
    poll();
    return () => ((stop = true), clearTimeout(timer));
  }, [id]);

  if (!p) return <p className="muted">{error ?? 'Confirming payment…'}</p>;
  return (
    <section className="narrow stack center">
      {p.status === 'CREATED' && <p>Confirming payment of {formatRupees(p.amountPaise)}…</p>}
      {p.status === 'SUCCEEDED' && <p className="status-ACTIVE">Paid {formatRupees(p.amountPaise)}. Your lunches are booked.</p>}
      {p.status === 'FAILED' && <p className="error">The payment did not go through. Nothing was charged; the lunches were released.</p>}
      {p.status === 'REFUNDED' && <p>The cook filled up before your payment arrived, so it has been refunded in full.</p>}
      <Link to={`/customer/subscriptions/${p.subscriptionId}`}>See the subscription</Link>
    </section>
  );
}

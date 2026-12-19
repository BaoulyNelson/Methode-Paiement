import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Printer,
  Trash2,
  X,
  ArrowUpCircle,
  AlertCircle,
  Save,
  RotateCcw,
} from 'lucide-react';
import {
  CompletedOrder,
  Customer,
  ORDER_STATUS_META,
  OrderStatus,
  PromoCode,
  StockMovement,
  StoreCategory,
  StoreProduct,
  StoreSettings,
  Supplier,
  formatHtg,
  formatUsd,
} from '../../data/storeData';
import { exportToCsv } from '../../utils/exportCsv';
import { BarcodeSvg } from '../BarcodeSvg';

/* ---------------- ORDERS & PAYMENTS PANEL ---------------- */

interface OrdersPanelProps {
  orders: CompletedOrder[];
  settings: StoreSettings;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

export const AdminOrdersPanel: React.FC<OrdersPanelProps> = ({
  orders,
  settings,
  onUpdateOrderStatus,
}) => {
  const [channelFilter, setChannelFilter] = useState<'all' | 'ecommerce' | 'pos'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [activeOrder, setActiveOrder] = useState<CompletedOrder | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (channelFilter !== 'all' && o.channel !== channelFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.payments.some((p) => (p.reference ?? '').toLowerCase().includes(q) || (p.checkNumber ?? '').toLowerCase().includes(q))
      );
    });
  }, [orders, channelFilter, statusFilter, search]);

  const handleExport = () => {
    exportToCsv(
      'ventes-commandes',
      ['Référence', 'Canal', 'Date', 'Client', 'Moyens', 'Statut', 'Sous-total USD', 'Remise USD', 'Taxe USD', 'Total USD'],
      filtered.map((o) => [
        o.id,
        o.channel === 'pos' ? 'Caisse POS' : 'E-commerce',
        new Date(o.createdAt).toLocaleString('fr-FR'),
        o.customerName,
        o.payments.map((p) => p.label).join(' + '),
        ORDER_STATUS_META[o.status].label,
        o.subtotalUsd.toFixed(2),
        o.discountUsd.toFixed(2),
        o.taxUsd.toFixed(2),
        o.totalUsd.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-white border border-[#E5E9F0] rounded-lg">
            {([
              ['all', 'Tout'],
              ['ecommerce', 'E-commerce'],
              ['pos', 'Caisse POS'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setChannelFilter(val)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  channelFilter === val ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
          >
            <option value="all">Tous les statuts</option>
            {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_META[st].label}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Référence, client, bordereau..."
            className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg w-52"
          />
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg cursor-pointer self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Exporter CSV
        </button>
      </div>

      <div className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            Aucune commande ne correspond à ces filtres.
          </div>
        ) : (
          <div className="overflow-x-auto table-scroll">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Référence</th>
                  <th className="py-3 px-4 font-semibold">Date & Canal</th>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Paiements</th>
                  <th className="py-3 px-4 font-semibold">Statut</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono font-semibold text-[#0F172A] whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#475569]">
                      <div>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {order.channel === 'pos' ? 'Caisse POS' : 'E-commerce'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                      {order.customerName}
                    </td>
                    <td className="py-3 px-4 text-[#475569]">
                      <div>{order.payments.map((p) => p.label).join(' + ')}</div>
                      {order.payments.some((p) => p.reference || p.checkNumber) && (
                        <div className="font-mono text-[10px] text-[#64748B]">
                          {order.payments
                            .map((p) => p.checkNumber ? `Chq #${p.checkNumber}` : p.reference)
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={order.status}
                        onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md border border-transparent cursor-pointer ${ORDER_STATUS_META[order.status].colorClass}`}
                      >
                        {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                          <option key={st} value={st} className="bg-white text-[#0F172A]">
                            {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#0F172A] text-right tabular-nums whitespace-nowrap">
                      {formatUsd(order.totalUsd)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {order.status === 'pending_verification' && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, 'paid')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Valider
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveOrder(order)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-md cursor-pointer"
                        >
                          Détail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setActiveOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E5E9F0] shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E5E9F0]">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">{settings.storeName}</h3>
                <p className="font-mono text-xs text-[#64748B]">{activeOrder.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-3 text-xs space-y-1 text-[#475569] border-b border-[#E5E9F0]">
              <p><strong className="text-[#0F172A]">Client :</strong> {activeOrder.customerName}</p>
              <p><strong className="text-[#0F172A]">Canal :</strong> {activeOrder.channel === 'pos' ? 'Caisse POS' : 'Boutique en ligne'}</p>
              {activeOrder.shippingAddress && (
                <p><strong className="text-[#0F172A]">Adresse :</strong> {activeOrder.shippingAddress}</p>
              )}
              <p><strong className="text-[#0F172A]">Statut :</strong> {ORDER_STATUS_META[activeOrder.status].label}</p>
            </div>
            <div className="py-3 space-y-2 text-xs border-b border-[#E5E9F0]">
              {activeOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>{it.quantity}× {it.name}</span>
                  <span className="font-mono tabular-nums">{formatUsd(it.unitPriceUsd * it.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="py-3 space-y-1 text-xs border-b border-[#E5E9F0]">
              <div className="flex justify-between font-bold text-sm">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatUsd(activeOrder.totalUsd)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Équivalent HTG</span>
                <span className="font-mono tabular-nums">{formatHtg(activeOrder.totalUsd * settings.htgRate)}</span>
              </div>
            </div>
            <div className="py-3 space-y-1.5 text-xs border-b border-[#E5E9F0]">
              <p className="font-semibold text-[#0F172A]">Règlement(s) :</p>
              {activeOrder.payments.map((p) => (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between text-[#475569]">
                    <span>{p.label}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {p.currency === 'HTG' ? formatHtg(p.amountInCurrency) : formatUsd(p.amountUsd)}
                    </span>
                  </div>
                  {p.method === 'cash' && (
                    <div className="font-mono text-[11px] text-[#64748B] flex justify-between">
                      <span>
                        Reçu :{' '}
                        {p.currency === 'HTG'
                          ? formatHtg(p.tenderedInCurrency ?? p.amountInCurrency)
                          : formatUsd(p.tenderedUsd ?? p.amountUsd)}
                      </span>
                      <span className="text-[#047857] font-semibold">
                        Rendu :{' '}
                        {p.currency === 'HTG'
                          ? formatHtg(p.changeInCurrency ?? 0)
                          : formatUsd(p.changeUsd ?? 0)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="pt-4 flex flex-col items-center gap-3">
              <BarcodeSvg value={activeOrder.id} format="CODE128" height={34} width={1.4} fontSize={10} margin={2} />
              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimer
                </button>
                {activeOrder.status !== 'refunded' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateOrderStatus(activeOrder.id, 'refunded');
                      setActiveOrder({ ...activeOrder, status: 'refunded' });
                    }}
                    className="py-2 px-3 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                  >
                    Rembourser
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- CATEGORIES CRUD PANEL ---------------- */

interface CategoriesPanelProps {
  categories: StoreCategory[];
  products: StoreProduct[];
  onAdd: (cat: StoreCategory) => void;
  onUpdate: (cat: StoreCategory, oldName: string) => void;
  onDelete: (catId: string) => void;
}

export const AdminCategoriesPanel: React.FC<CategoriesPanelProps> = ({
  categories,
  products,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<StoreCategory | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      onUpdate({ ...editing, name: name.trim(), description: description.trim() }, editing.name);
      setEditing(null);
    } else {
      onAdd({ id: `cat-${Date.now()}`, name: name.trim(), description: description.trim() });
    }
    setName('');
    setDescription('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-[#E5E9F0] rounded-xl p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          {editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        </h3>
        <input
          required
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Accessoires PC"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description courte..."
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            {editing ? 'Enregistrer' : 'Ajouter'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setName('');
                setDescription('');
              }}
              className="py-2 px-3 text-xs font-semibold text-[#475569] bg-[#F1F5F9] rounded-lg cursor-pointer"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-8 bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#64748B]">
            <tr>
              <th className="py-3 px-4 font-semibold">Catégorie</th>
              <th className="py-3 px-4 font-semibold">Description</th>
              <th className="py-3 px-4 font-semibold text-right">Produits</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.name).length;
              return (
                <tr key={cat.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4 font-semibold text-[#0F172A]">{cat.name}</td>
                  <td className="py-3 px-4 text-[#64748B]">{cat.description || '—'}</td>
                  <td className="py-3 px-4 font-mono text-right tabular-nums">{count}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(cat);
                        setName(cat.name);
                        setDescription(cat.description);
                      }}
                      className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-md cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- CUSTOMERS CRM CRUD PANEL ---------------- */

interface CustomersPanelProps {
  customers: Customer[];
  orders: CompletedOrder[];
  onAdd: (c: Customer) => void;
  onUpdate: (c: Customer) => void;
  onDelete: (id: string) => void;
}

export const AdminCustomersPanel: React.FC<CustomersPanelProps> = ({
  customers,
  orders,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Port-au-Prince');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      onUpdate({
        ...editing,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
      });
      setEditing(null);
    } else {
      onAdd({
        id: `cust-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      });
    }
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setNotes('');
  };

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-[#E5E9F0] rounded-xl p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          {editing ? 'Modifier le client' : 'Ajouter un client CRM'}
        </h3>
        <input
          required
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom complet *"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Téléphone (+509...)"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Ville"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Adresse de livraison"
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes internes..."
          className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            {editing ? 'Enregistrer' : 'Créer le client'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setName('');
                setEmail('');
                setPhone('');
                setAddress('');
                setNotes('');
              }}
              className="py-2 px-3 text-xs font-semibold text-[#475569] bg-[#F1F5F9] rounded-lg cursor-pointer"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-8 space-y-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un client par nom, téléphone, ville..."
          className="w-full sm:w-80 px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
        />
        <div className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto table-scroll">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Contact</th>
                  <th className="py-3 px-4 font-semibold text-right">Achats</th>
                  <th className="py-3 px-4 font-semibold text-right">Total dépensé</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((c) => {
                  const custOrders = orders.filter(
                    (o) =>
                      o.status !== 'refunded' &&
                      (o.customerId === c.id ||
                        o.customerName.toLowerCase() === c.name.toLowerCase())
                  );
                  const spent = custOrders.reduce((s, o) => s + o.totalUsd, 0);
                  return (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F172A]">{c.name}</p>
                        <p className="text-[11px] text-[#64748B]">{c.city}</p>
                      </td>
                      <td className="py-3 px-4 text-[#475569]">
                        <p className="font-mono">{c.phone || '—'}</p>
                        <p className="text-[11px] text-[#64748B]">{c.email || '—'}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-right tabular-nums">
                        {custOrders.length}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F172A] text-right tabular-nums whitespace-nowrap">
                        {formatUsd(spent)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(c);
                            setName(c.name);
                            setEmail(c.email);
                            setPhone(c.phone);
                            setCity(c.city);
                            setAddress(c.address || '');
                            setNotes(c.notes || '');
                          }}
                          className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-md cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(c.id)}
                          className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- SUPPLIERS & STOCK INTAKE ---------------- */

interface SuppliersPanelProps {
  suppliers: Supplier[];
  products: StoreProduct[];
  movements: StockMovement[];
  onAddSupplier: (s: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  onRestockProduct: (productId: string, qty: number, supplierName: string, ref: string) => void;
}

export const AdminSuppliersPanel: React.FC<SuppliersPanelProps> = ({
  suppliers,
  products,
  movements,
  onAddSupplier,
  onDeleteSupplier,
  onRestockProduct,
}) => {
  const [supName, setSupName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [specialty, setSpecialty] = useState('');

  const [restockProductId, setRestockProductId] = useState(products[0]?.id ?? '');
  const [restockQty, setRestockQty] = useState(10);
  const [restockSupplier, setRestockSupplier] = useState(suppliers[0]?.name ?? 'Fournisseur direct');
  const [restockRef, setRestockRef] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProductId || restockQty <= 0) return;
    onRestockProduct(
      restockProductId,
      restockQty,
      restockSupplier,
      restockRef.trim() || `BL-${Math.floor(1000 + Math.random() * 8999)}`
    );
    const prod = products.find((p) => p.id === restockProductId);
    setFeedback(`+${restockQty} unités ajoutées sur « ${prod?.name ?? 'produit'} ».`);
    setRestockRef('');
    window.setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Stock Intake Form */}
      <form
        onSubmit={handleRestock}
        className="bg-white border border-[#E5E9F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <ArrowUpCircle className="w-4 h-4 text-[#047857]" />
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            Entrée de stock / Bon de réception fournisseur
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={restockProductId}
            onChange={(e) => setRestockProductId(e.target.value)}
            className="lg:col-span-2 px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Stock actuel : {p.stock})
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={restockQty}
            onChange={(e) => setRestockQty(Math.max(1, Number(e.target.value) || 1))}
            placeholder="Quantité"
            className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
          />
          <input
            type="text"
            value={restockRef}
            onChange={(e) => setRestockRef(e.target.value)}
            placeholder="N° bon / facture"
            className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
          />
          <button
            type="submit"
            className="py-2 px-4 text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg cursor-pointer"
          >
            Enregistrer l’entrée
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#64748B]">Fournisseur :</span>
          <select
            value={restockSupplier}
            onChange={(e) => setRestockSupplier(e.target.value)}
            className="px-2.5 py-1 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
            <option value="Fournisseur direct">Fournisseur direct</option>
          </select>
          {feedback && <span className="text-[#047857] font-medium ml-2">{feedback}</span>}
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Add Supplier */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!supName.trim()) return;
            onAddSupplier({
              id: `sup-${Date.now()}`,
              name: supName.trim(),
              contactName: contactName.trim(),
              phone: phone.trim(),
              email: '',
              city: city.trim(),
              specialty: specialty.trim(),
            });
            setSupName('');
            setContactName('');
            setPhone('');
            setCity('');
            setSpecialty('');
          }}
          className="lg:col-span-4 bg-white border border-[#E5E9F0] rounded-xl p-5 space-y-3"
        >
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            Nouveau fournisseur
          </h3>
          <input required type="text" value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Entreprise *" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
          <input type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Nom du contact" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
          <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Téléphone" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
          <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ville / Pays" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
          <input type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Spécialité produits" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
          <button type="submit" className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer">
            Ajouter le fournisseur
          </button>
        </form>

        {/* Suppliers & Stock Journal */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E9F0] font-display text-xs font-bold text-[#0F172A]">
              Annuaire fournisseurs ({suppliers.length})
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {suppliers.map((s) => (
                <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">{s.name}</p>
                    <p className="text-[#64748B] truncate">
                      {s.contactName} · {s.phone} · {s.city} · {s.specialty}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSupplier(s.id)}
                    className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E9F0] font-display text-xs font-bold text-[#0F172A]">
              Journal des mouvements de stock ({movements.length})
            </div>
            <div className="overflow-x-auto table-scroll max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#64748B] sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Date</th>
                    <th className="py-2.5 px-4 font-semibold">Produit</th>
                    <th className="py-2.5 px-4 font-semibold">Motif</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Variation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 text-[#64748B] whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#0F172A]">{m.productName}</td>
                      <td className="py-2.5 px-4 text-[#475569]">
                        {m.reason} {m.reference ? `(${m.reference})` : ''}
                      </td>
                      <td className={`py-2.5 px-4 font-mono font-bold text-right tabular-nums ${m.delta >= 0 ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                        {m.delta >= 0 ? `+${m.delta}` : m.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- PROMO CODES CRUD ---------------- */

interface PromosPanelProps {
  promos: PromoCode[];
  onAdd: (p: PromoCode) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export const AdminPromosPanel: React.FC<PromosPanelProps> = ({
  promos,
  onAdd,
  onToggle,
  onDelete,
}) => {
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState(10);
  const [minOrderUsd, setMinOrderUsd] = useState(50);
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!normalized) return;
    onAdd({
      id: `promo-${Date.now()}`,
      code: normalized,
      type,
      value,
      minOrderUsd,
      active: true,
      usageCount: 0,
      description:
        description.trim() ||
        (type === 'percent' ? `${value} % de remise` : `${value} USD offerts`),
    });
    setCode('');
    setDescription('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 bg-white border border-[#E5E9F0] rounded-xl p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          Créer un code promo
        </h3>
        <input
          required
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Ex. NOEL15"
          className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#CBD5E1] rounded-lg"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
            className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
          >
            <option value="percent">Pourcentage (%)</option>
            <option value="fixed">Montant fixe (USD)</option>
          </select>
          <input
            type="number"
            min={1}
            step={0.5}
            value={value}
            onChange={(e) => setValue(Math.max(1, Number(e.target.value) || 1))}
            className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
          />
        </div>
        <label className="block">
          <span className="text-[11px] text-[#64748B] block mb-1">Commande minimum (USD)</span>
          <input
            type="number"
            min={0}
            value={minOrderUsd}
            onChange={(e) => setMinOrderUsd(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
          />
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description courte"
          className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
        />
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Publier le code promo
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E5E9F0] text-xs text-[#475569]">
          Les codes actifs s’appliquent immédiatement dans le panier E-commerce et la Caisse POS.
        </div>
        <div className="divide-y divide-[#F1F5F9]">
          {promos.map((p) => (
            <div key={p.id} className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-mono text-sm font-bold text-[#0F172A]">{p.code}</p>
                <p className="text-[#64748B]">
                  {p.type === 'percent' ? `-${p.value} %` : `-${formatUsd(p.value)}`} · Min. {formatUsd(p.minOrderUsd)} · {p.usageCount} utilisation{p.usageCount > 1 ? 's' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggle(p.id)}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                    p.active
                      ? 'bg-[#ECFDF5] text-[#047857]'
                      : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  {p.active ? 'Actif' : 'Désactivé'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(p.id)}
                  className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- STORE SETTINGS PANEL ---------------- */

interface SettingsPanelProps {
  settings: StoreSettings;
  onSave: (s: StoreSettings) => void;
  onResetDemoData: () => void;
}

export const AdminSettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSave,
  onResetDemoData,
}) => {
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E9F0] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-display text-base font-bold text-[#0F172A]">
          Paramètres généraux de la boutique & du POS
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">Nom commercial</span>
            <input
              type="text"
              value={draft.storeName}
              onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">Téléphone</span>
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </label>
          <label className="sm:col-span-2 block">
            <span className="text-xs text-[#64748B] block mb-1">Slogan</span>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">E-mail de contact</span>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">Adresse physique</span>
            <input
              type="text"
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">Taux de change (1 USD en HTG)</span>
            <input
              type="number"
              min={1}
              step={0.1}
              value={draft.htgRate}
              onChange={(e) => setDraft({ ...draft, htgRate: Math.max(1, Number(e.target.value) || 133.5) })}
              className="w-full px-3 py-2 text-sm font-mono font-bold border border-[#CBD5E1] rounded-lg tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#64748B] block mb-1">Taxe TCA par défaut (%)</span>
            <input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={draft.defaultTaxPct}
              onChange={(e) => setDraft({ ...draft, defaultTaxPct: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
            />
          </label>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Enregistrer les paramètres
          </button>
          {saved && (
            <span className="text-xs font-medium text-[#047857]">Paramètres appliqués partout.</span>
          )}
        </div>
      </form>

      <div className="bg-white border border-[#FECACA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Réinitialiser la démonstration</p>
            <p className="text-xs text-[#64748B]">
              Restaure les produits, clients, commandes et paramètres d’exemple initiaux.
            </p>
          </div>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                setConfirmReset(false);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg cursor-pointer"
            >
              Confirmer
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 text-xs font-semibold text-[#475569] bg-[#F1F5F9] rounded-lg cursor-pointer"
            >
              Annuler
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

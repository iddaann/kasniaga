import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { BottomNav } from './components/BottomNav';
import { HeaderBar } from './components/HeaderBar';
import { ProductSheet } from './components/ProductSheet';
import { QuickAddSheet, type QuickAddMode } from './components/QuickAddSheet';
import { TransactionDetailSheet } from './components/TransactionDetailSheet';
import { LedgerProvider, useLedger } from './context/LedgerContext';
import { DashboardView } from './pages/DashboardView';
import { HistoryView } from './pages/HistoryView';
import { ReportView } from './pages/ReportView';
import { StockView } from './pages/StockView';
import type { ActiveTab, Product, Transaction } from './types/ledger';

const AppShell: React.FC = () => {
  const { state, clearToBlank } = useLedger();

  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>('sale');
  const [quickAddProductId, setQuickAddProductId] = useState<string | null>(null);

  const [productSheetOpen, setProductSheetOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [returnToQuickAdd, setReturnToQuickAdd] = useState<QuickAddMode | null>(null);

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [clearDemoDialogOpen, setClearDemoDialogOpen] = useState(false);
  const [shopNameInput, setShopNameInput] = useState('');

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const lowStockAlertCount = useMemo(
    () => state.products.filter((p) => p.stock <= p.minStock).length,
    [state.products]
  );

  const openQuickAdd = (mode: QuickAddMode = 'sale', productId: string | null = null) => {
    setQuickAddMode(mode);
    setQuickAddProductId(productId);
    setQuickAddOpen(true);
  };

  const openProductModal = (product: Product | null = null) => {
    setEditingProduct(product);
    setProductSheetOpen(true);
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip text-slate-900">
      <AmbientBackdrop />

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex justify-center px-4">
          <div className="animate-fade-scale flex items-center gap-2 rounded-full border border-white/90 bg-slate-900/90 px-4 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-md">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      <HeaderBar
        onOpenClearDemo={() => {
          setShopNameInput('');
          setClearDemoDialogOpen(true);
        }}
      />

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-3.5">
        {activeTab === 'beranda' && (
          <DashboardView
            onOpenQuickAdd={openQuickAdd}
            onNavigate={setActiveTab}
            onSelectTransaction={setSelectedTx}
            onClearDemo={() => {
              setShopNameInput('');
              setClearDemoDialogOpen(true);
            }}
          />
        )}

        {activeTab === 'stok' && (
          <StockView onOpenProductModal={openProductModal} onOpenQuickAdd={openQuickAdd} />
        )}

        {activeTab === 'riwayat' && <HistoryView onSelectTransaction={setSelectedTx} />}

        {activeTab === 'laporan' && <ReportView onNotify={showToast} />}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenQuickAdd={() => openQuickAdd('sale', null)}
        lowStockAlertCount={lowStockAlertCount}
      />

      <QuickAddSheet
        open={quickAddOpen}
        initialMode={quickAddMode}
        preselectedProductId={quickAddProductId}
        onClose={() => setQuickAddOpen(false)}
        onRequestNewProduct={(activeMode) => {
          setQuickAddOpen(false);
          setReturnToQuickAdd(activeMode);
          openProductModal(null);
        }}
        onNotify={showToast}
      />

      <ProductSheet
        open={productSheetOpen}
        editingProduct={editingProduct}
        onClose={() => {
          setProductSheetOpen(false);
          setReturnToQuickAdd(null);
        }}
        onSaved={(created) => {
          showToast(`Produk "${created.name}" ditambahkan`);
          if (returnToQuickAdd) {
            const targetMode = returnToQuickAdd;
            setReturnToQuickAdd(null);
            openQuickAdd(targetMode, created.id);
          }
        }}
      />

      <TransactionDetailSheet
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onDeleted={showToast}
      />

      {/* Start Fresh / Clear Demo Dialog */}
      {clearDemoDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 backdrop-blur-[3px] sm:items-center sm:p-4"
          onClick={() => setClearDemoDialogOpen(false)}
        >
          <div
            className="glass-sheet animate-sheet-up w-full rounded-t-[28px] px-4 pb-6 pt-4 sm:max-w-md sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300/80 sm:hidden" />
            <h2 className="text-base font-extrabold text-slate-900">
              Mulai Catatan Usaha Anda
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-600">
              Data simulasi contoh akan dihapus sehingga Anda bisa langsung memasukkan produk dan penjualan asli hari ini.
            </p>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Nama Usaha / Toko Anda
              </label>
              <input
                type="text"
                value={shopNameInput}
                onChange={(e) => setShopNameInput(e.target.value)}
                placeholder="Contoh: Warung Mbak Sari"
                className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setClearDemoDialogOpen(false)}
                className="glass-pill flex-1 rounded-2xl py-3 text-xs font-bold text-slate-700"
              >
                Tetap Lihat Contoh
              </button>
              <button
                type="button"
                onClick={() => {
                  clearToBlank(shopNameInput.trim() || 'Usaha Harian Saya');
                  setClearDemoDialogOpen(false);
                  showToast('Data siap! Silakan tambah produk pertama Anda.');
                }}
                className="flex-1 rounded-2xl bg-gradient-to-r from-[#3b5bff] to-[#5668ff] py-3 text-xs font-extrabold text-white shadow-md"
              >
                Kosongkan & Mulai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <LedgerProvider>
      <AppShell />
    </LedgerProvider>
  );
}

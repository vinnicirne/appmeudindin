'use client';

import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { logoutAction } from '@/app/actions/authActions';
import { ConfirmModal } from '@/components/ui/ConfirmModal';

export function LogoutButton() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function handleLogout() {
    setIsSigningOut(true);

    try {
      const result = await logoutAction();
      if (result.success) {
        window.location.replace('/login');
        return;
      }
    } catch {
      // Keep the menu available for a retry if the request fails.
    }

    toast.error('Não foi possível sair da conta. Tente novamente.');
    setIsSigningOut(false);
  }

  return (
    <>
    <button
      type="button"
      onClick={() => setShowConfirm(true)}
      disabled={isSigningOut}
      className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
    >
      <span aria-hidden="true" className="material-symbols-outlined text-[20px]">logout</span>
      {isSigningOut ? 'Saindo…' : 'Sair da conta'}
    </button>
    <ConfirmModal
      isOpen={showConfirm}
      title="Sair da conta?"
      description="Você precisará entrar novamente para acessar o Meu DinDin neste dispositivo."
      onCancel={() => setShowConfirm(false)}
      onConfirm={() => {
        setShowConfirm(false);
        void handleLogout();
      }}
    />
    </>
  );
}

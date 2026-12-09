'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { enablePushWithFeedback } from '@/utils/firebase/firebase';
import { ThemeToggleIcon } from '@/components/ThemeToggleIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { LogoutButton } from './LogoutButton';

interface HeaderProps {
  accountId: string;
  isAdmin?: boolean;
  isAffiliate?: boolean;
}

export function Header({ accountId, isAdmin, isAffiliate }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function handleSearchClick() {
    router.push('/transactions');
  }

  return (
    <>
      <header className="sm:hidden flex items-center justify-between p-4 bg-background border-b border-border/50 sticky top-0 z-40">
        {/* Menu Hambúrguer + Logo */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMenuOpen(true)}
            title="Menu Principal"
            className="w-9 h-9 -ml-1 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground"
          >
            <span className="material-symbols-outlined text-[26px]">menu</span>
          </button>

          <Link href="/app" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-lg shadow-sm">
              $
            </div>
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">Meu DinDin</h1>
          </Link>
        </div>
        
        {/* Ações da Direita: Busca + Notificações */}
        <div className="flex items-center gap-1 text-foreground">
          <ThemeToggleIcon />
          <button 
            onClick={handleSearchClick}
            title="Buscar Lançamentos"
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <span className="material-symbols-outlined text-[24px]">search</span>
          </button>
          
          <button 
            onClick={() => enablePushWithFeedback(accountId)}
            title="Alertas & Notificações"
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors relative"
          >
            <span className="material-symbols-outlined text-[24px]">notifications</span>
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-background"></span>
          </button>
        </div>
      </header>

      {/* Menu Gaveta Mobile (Drawer Deslizando da Esquerda) */}
      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-50 sm:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsMenuOpen(false)}
            />

            {/* Gaveta lateral deslizando da esquerda */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="absolute left-0 top-0 bottom-0 w-4/5 max-w-xs bg-card border-r border-border p-6 shadow-2xl flex flex-col overflow-y-auto"
            >
              <div className="flex min-h-28 flex-1 flex-col">
                {/* Topo da Gaveta */}
                <div className="flex shrink-0 items-center justify-between pb-4 mb-4 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold text-lg">
                      $
                    </div>
                    <span className="font-extrabold text-lg text-foreground">Meu DinDin</span>
                  </div>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>

                {/* Links do Menu */}
                <nav aria-label="Menu principal" className="flex flex-1 flex-col gap-2 overflow-y-auto">
                  <DrawerItem 
                    href="/app" 
                    icon="home"
                    label="Início"
                    active={pathname === '/app'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem
                    href="/saude-financeira"
                    icon="space_dashboard"
                    label="Saúde Financeira"
                    active={pathname === '/saude-financeira'}
                    onClick={() => setIsMenuOpen(false)}
                  />
                  <DrawerItem 
                    href="/graphics" 
                    icon="pie_chart" 
                    label="Gráficos" 
                    active={pathname === '/graphics'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem 
                    href="/transactions" 
                    icon="receipt_long" 
                    label="Extrato" 
                    active={pathname === '/transactions'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem
                    href="/categories"
                    icon="category"
                    label="Minhas categorias"
                    active={pathname === '/categories'}
                    onClick={() => setIsMenuOpen(false)}
                  />
                  <DrawerItem 
                    href="/vaults" 
                    icon="account_balance" 
                    label="Caixinhas" 
                    active={pathname === '/vaults'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem 
                    href="/planning" 
                    icon="savings" 
                    label="Metas" 
                    active={pathname === '/planning'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem 
                    href="/budgets" 
                    icon="donut_large" 
                    label="Teto de Gastos" 
                    active={pathname === '/budgets'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                  <DrawerItem
                    href="/bonus"
                    icon="redeem"
                    label="Bônus"
                    active={pathname === '/bonus'}
                    onClick={() => setIsMenuOpen(false)}
                  />

                  
                  {isAffiliate && (
                    <DrawerItem 
                      href="/affiliate" 
                      icon="handshake" 
                      label="Área de Parceiro" 
                      active={pathname === '/affiliate'} 
                      onClick={() => setIsMenuOpen(false)} 
                    />
                  )}

                  <DrawerItem 
                    href="/reports" 
                    icon="summarize" 
                    label="Relatórios"
                    active={pathname === '/reports'} 
                    onClick={() => setIsMenuOpen(false)} 
                  />
                </nav>
              </div>

              <nav aria-label="Conta" className="mt-2 flex shrink-0 flex-col gap-1 border-t border-border pt-2">
                <DrawerItem
                  href="/profile"
                  icon="person"
                  label="Meu Perfil"
                  active={pathname === '/profile'}
                  onClick={() => setIsMenuOpen(false)}
                />
                {isAdmin && (
                  <DrawerItem
                    href="/admin"
                    icon="admin_panel_settings"
                    label="Painel Admin"
                    active={pathname.startsWith('/admin')}
                    onClick={() => setIsMenuOpen(false)}
                  />
                )}
                <LogoutButton />
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function DrawerItem({ href, icon, label, active = false, onClick }: { href: string; icon: string; label: string; active?: boolean; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-bold text-sm ${
        active
          ? 'bg-primary text-primary-foreground shadow-md'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      <span aria-hidden="true" className="material-symbols-outlined text-2xl">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

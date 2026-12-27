import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, Phone, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function FloatingContact() {
  const { settings, cartCount, isCartOpen } = useStore();
  const location = useLocation();
  const [expanded, setExpanded] = useState(true);

  // Hide on admin or when CartDrawer is open
  if (location.pathname.startsWith('/admin') || isCartOpen) {
    return null;
  }

  const facebookUrl =
    settings?.facebookUrl || 'https://web.facebook.com/KidoDragonfly';
  const zaloUrl = settings?.zaloUrl || 'https://zalo.me/';
  const hotline = (settings?.hotline || '0900000000').replace(/\s+/g, '');

  // Shift up slightly on mobile if the quick-order cart bar is visible
  const bottomOffsetClass =
    cartCount > 0 ? 'bottom-24 sm:bottom-6' : 'bottom-5 sm:bottom-6';

  return (
    <div
      className={`fixed right-4 sm:right-6 ${bottomOffsetClass} z-30 flex flex-col items-end gap-2.5 transition-transform duration-200`}
      aria-label="Kênh liên hệ nhanh"
    >
      {expanded && (
        <div className="flex flex-col items-end gap-2.5">
          {/* Facebook Circle Button */}
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Nhắn tin Facebook Thị Nở"
            title="Facebook Thị Nở"
            className="group flex items-center gap-2.5"
          >
            <span className="hidden sm:inline-block px-3 py-1.5 rounded-lg bg-[#181C19]/90 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap shadow-sm">
              Facebook Thị Nở
            </span>
            <span className="w-12 h-12 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-md flex items-center justify-center transition-transform duration-150 hover:scale-105">
              <svg
                className="w-5 h-5 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
              </svg>
            </span>
          </a>

          {/* Zalo Circle Button */}
          <a
            href={zaloUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat Zalo đặt món"
            title="Chat Zalo đặt món"
            className="group flex items-center gap-2.5"
          >
            <span className="hidden sm:inline-block px-3 py-1.5 rounded-lg bg-[#181C19]/90 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap shadow-sm">
              Chat Zalo
            </span>
            <span className="w-12 h-12 rounded-full bg-[#0068FF] hover:bg-[#0057D9] text-white shadow-md flex items-center justify-center font-extrabold text-xs tracking-tight transition-transform duration-150 hover:scale-105">
              Zalo
            </span>
          </a>

          {/* Hotline Circle Button */}
          <a
            href={`tel:${hotline}`}
            aria-label={`Gọi Hotline ${settings?.hotline || '0900 000 000'}`}
            title={`Hotline: ${settings?.hotline || '0900 000 000'}`}
            className="group flex items-center gap-2.5"
          >
            <span className="hidden sm:inline-block px-3 py-1.5 rounded-lg bg-[#181C19]/90 text-white text-xs font-mono tabular-nums font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap shadow-sm">
              {settings?.hotline || '0900 000 000'}
            </span>
            <span className="w-12 h-12 rounded-full bg-[#2D6A4F] hover:bg-[#1B4332] text-white shadow-md flex items-center justify-center transition-transform duration-150 hover:scale-105">
              <Phone className="w-5 h-5" />
            </span>
          </a>
        </div>
      )}

      {/* Toggle Button to collapse/expand floating circles */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-label={expanded ? 'Thu gọn nút liên hệ' : 'Mở nút liên hệ Zalo, Facebook'}
        aria-expanded={expanded}
        className="w-11 h-11 rounded-full bg-[#181C19] hover:bg-[#2D6A4F] text-white shadow-md flex items-center justify-center transition-colors duration-150 cursor-pointer"
      >
        {expanded ? (
          <X className="w-4 h-4" />
        ) : (
          <MessageCircle className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}

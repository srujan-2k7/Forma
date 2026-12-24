import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_IN_OUT } from './MotionPrimitives';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const ModalSheet: React.FC<ModalSheetProps> = ({
  open,
  onClose,
  title,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_IN_OUT }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={title ?? 'Modal dialog'}
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE_IN_OUT }}
            className="w-full max-w-[430px] max-h-[88vh] bg-[#F9F9F7] dark:bg-[#050505] rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <span className="w-10 h-1 rounded-full bg-[#111111]/15 dark:bg-white/15" />
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#111111]/6 dark:border-white/8">
              <h2 className="text-[17px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F3] truncate">
                {title}
              </h2>
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close"
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.06 }}
                transition={{ duration: 0.15, ease: EASE_IN_OUT }}
                className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-[#6B6B68] hover:text-[#111111] hover:bg-black/5 dark:text-[#9C9C97] dark:hover:text-white dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </motion.button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

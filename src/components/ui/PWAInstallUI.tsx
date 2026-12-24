import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Card } from './Card';
import { ModalSheet } from './ModalSheet';
import { EASE_IN_OUT } from './MotionPrimitives';
import { PillButton } from './PillButton';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (variant === 'compact') {
    if (isInstalled || (!isInstallable && !isIOS)) {
      return null;
    }

    return (
      <>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.03 }}
          transition={{ duration: 0.16, ease: EASE_IN_OUT }}
          onClick={() => {
            if (isInstallable) {
              install();
            } else {
              setGuideOpen(true);
            }
          }}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] text-xs font-bold shadow-sm cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#E8603C]" strokeWidth={2.2} />
          Install
        </motion.button>

        <IOSInstallModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      </>
    );
  }

  return (
    <>
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F1F1ED] dark:bg-[#1C1C1C] flex items-center justify-center shrink-0">
              {isInstalled ? (
                <CheckCircle2 className="w-4 h-4 text-[#E8603C]" strokeWidth={2} />
              ) : (
                <Smartphone className="w-4 h-4 text-[#111111] dark:text-[#F5F5F3]" strokeWidth={1.9} />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F3]">
                {isInstalled ? 'App Installed' : 'Install Forma App'}
              </p>
              <p className="text-[11px] text-[#6B6B68] dark:text-[#9C9C97] leading-snug">
                {isInstalled
                  ? 'Running in standalone offline mode'
                  : isInIframe
                  ? 'Open the published app link directly in Chrome or Safari to install'
                  : isInstallable
                  ? 'Add Forma to your home screen for offline use'
                  : isIOS
                  ? 'Add to Home Screen via Safari Share menu'
                  : 'Use browser menu → Add to Home screen / Install app'}
              </p>
            </div>
          </div>

          {!isInstalled && (isInstallable || isIOS) && (
            <PillButton
              size="sm"
              onClick={() => {
                if (isInstallable) {
                  install();
                } else {
                  setGuideOpen(true);
                }
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Install
            </PillButton>
          )}
        </div>
      </Card>

      <IOSInstallModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  );
};

const IOSInstallModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => (
  <ModalSheet open={open} onClose={onClose} title="Install on iPhone / iPad">
    <div className="space-y-4 pb-2">
      <p className="text-sm text-[#6B6B68] dark:text-[#9C9C97] leading-relaxed">
        Install Forma directly to your home screen for full-screen offline workouts:
      </p>
      <div className="space-y-2.5">
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
          <span className="w-7 h-7 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
            1
          </span>
          <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F3] inline-flex items-center gap-1.5 flex-wrap">
            Tap the <Share className="w-3.5 h-3.5 text-[#E8603C] inline" /> <strong>Share</strong> button in Safari
          </p>
        </div>
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#ECECE8]/70 dark:bg-[#161616]">
          <span className="w-7 h-7 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F3]">
            Scroll down and tap <strong>Add to Home Screen</strong>
          </p>
        </div>
      </div>
      <PillButton fullWidth size="md" onClick={onClose}>
        Got it
      </PillButton>
    </div>
  </ModalSheet>
);

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.22, ease: EASE_IN_OUT }}
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F3] dark:text-[#111111] text-[11px] font-bold shadow-lg"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#E8603C]" />
          Offline Mode · Local data active
        </motion.div>
      )}
    </AnimatePresence>
  );
};

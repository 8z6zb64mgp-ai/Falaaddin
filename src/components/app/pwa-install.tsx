import { Download, Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { useI18n } from "@/lib/i18n";

export function PWAInstallButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [iosOpen, setIosOpen] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button
        variant="soft"
        size="sm"
        className={className ?? "rounded-full"}
        onClick={() => void install()}
      >
        <Download aria-hidden="true" />
        {t.pwa.install}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="soft"
          size="sm"
          className={className ?? "rounded-full"}
          onClick={() => setIosOpen(true)}
        >
          <Share2 aria-hidden="true" />
          {t.pwa.installIos}
        </Button>
        <Dialog open={iosOpen} onOpenChange={setIosOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.pwa.iosTitle}</DialogTitle>
              <DialogDescription>{t.pwa.iosBody}</DialogDescription>
            </DialogHeader>
            <ol className="space-y-2 text-sm text-foreground/90">
              <li>1. {t.pwa.iosStep1}</li>
              <li>2. {t.pwa.iosStep2}</li>
              <li>3. {t.pwa.iosStep3}</li>
            </ol>
            <Button
              variant="gold"
              className="mt-2 w-full rounded-full"
              onClick={() => setIosOpen(false)}
            >
              {t.pwa.close}
            </Button>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return null;
}

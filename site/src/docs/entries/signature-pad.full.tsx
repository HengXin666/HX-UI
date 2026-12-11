import { useIsMobile } from "@/hooks/use-mobile";
import { InvoiceScene } from "./signature/invoice-scene";
import { PhoneFrame } from "./signature/phone-frame";
import { THEMES, signaturePad } from "./signature-pad";
import { sceneOptions } from "./signature-pad.demo";

/** 整页: 手机上就是这个签署页本身, 平板和桌面放进手机框 */
export default function SignaturePadFullPage() {
  const phone = useIsMobile();
  const theme = THEMES.paper;
  const scene = <InvoiceScene options={sceneOptions(signaturePad.defaults)} />;
  return (
    <div className={theme.className} data-theme={theme.dataTheme} style={theme.vars}>
      <div className="h-dvh w-full bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)]">
        {phone ? scene : <PhoneFrame>{scene}</PhoneFrame>}
      </div>
    </div>
  );
}

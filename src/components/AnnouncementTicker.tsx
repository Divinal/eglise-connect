import { useAccueilBlocs } from "@/hooks/useAccueil";
import { CONTENUS_DEFAUT } from "@/lib/accueilDefaults";

// Les annonces se modifient dans /admin/accueil, onglet « Bande passante »
const AnnouncementTicker = () => {
  const { data, isError } = useAccueilBlocs();
  const annonces = (data ?? (isError ? CONTENUS_DEFAUT : [])).filter(b => b.section === "ticker").map(b => b.titre);

  if (data && annonces.length === 0) return null;

  // Avec peu d'annonces, on les répète pour que la bande reste toujours remplie
  const longueur = annonces.join("").length;
  const repetitions = longueur ? Math.ceil(400 / longueur) : 0;
  const tickerText = Array.from({ length: repetitions }, () => annonces).flat().join("     ·     ");
  const duree = Math.max(45, Math.round(tickerText.length / 9));

  return (
    <div className="bg-black/80 overflow-hidden">
      <style>{`
        @keyframes eec-ticker {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .eec-ticker-inner {
          display: inline-flex;
          white-space: nowrap;
          animation: eec-ticker 45s linear infinite;
        }
      `}</style>
      <div className="flex items-center h-8">
        <div className="shrink-0 bg-gold text-[11px] font-bold px-3 h-full flex items-center text-navy-dark tracking-wide border-r border-white/20">
          ANNONCES
        </div>
        <div className="overflow-hidden flex-1">
          <div className="eec-ticker-inner" style={{ animationDuration: `${duree}s` }}>
            <span className="text-white/90 text-xs px-10">{tickerText}</span>
            <span className="text-white/90 text-xs px-10" aria-hidden="true">{tickerText}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementTicker;

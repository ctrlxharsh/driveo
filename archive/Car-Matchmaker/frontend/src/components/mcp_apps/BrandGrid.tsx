import React from "react";
import { Shield, Sparkles, ChevronRight, Award, Compass } from "lucide-react";
import { BrandGridProps, BrandItem } from "../../types/a2ui";
import { BrandLogo } from "../common/BrandLogo";

interface BrandGridComponentProps extends BrandGridProps {
  onSelectBrand?: (brandName: string) => void;
}

const DEFAULT_BRANDS: BrandItem[] = [
  { id: "bmw", name: "BMW", badge: "German Engineering", description: "Ultimate Driving Machine & M Performance", modelCount: 540, country: "Germany" },
  { id: "tesla", name: "Tesla", badge: "EV Pioneer", description: "Autopilot, Full Self-Driving & Instant Torque", modelCount: 480, country: "USA" },
  { id: "ford", name: "Ford", badge: "Built Tough", description: "Iconic Trucks, Mustangs & EV Mach-E", modelCount: 620, country: "USA" },
  { id: "toyota", name: "Toyota", badge: "Hybrid Leader", description: "Unmatched Reliability & Synergy Drive", modelCount: 710, country: "Japan" },
  { id: "chevrolet", name: "Chevrolet", badge: "American Muscle", description: "Silverado HD, Corvettes & Bolt EVs", modelCount: 550, country: "USA" },
  { id: "tata", name: "Tata", badge: "Safety & EVs", description: "Nexon EV, Harrier & Ziptron Electric", modelCount: 401, country: "India" },
];

export const BrandGrid: React.FC<BrandGridComponentProps> = ({
  title = "Select Preferred Manufacturer",
  subtitle = "Choose a brand to explore available trims from our FastMCP catalog microservices",
  brands = DEFAULT_BRANDS,
  onSelectBrand,
}) => {
  const displayBrands = React.useMemo(() => {
    if (brands && brands.length > 0 && brands !== DEFAULT_BRANDS) {
      return brands;
    }
    const t = title.toLowerCase();
    if (t.includes("indian") || t.includes("tata")) {
      return DEFAULT_BRANDS.filter(b => b.country === "India" || b.id === "tata");
    }
    if (t.includes("german") || t.includes("bmw")) {
      return DEFAULT_BRANDS.filter(b => b.country === "Germany" || b.id === "bmw");
    }
    if (t.includes("american") || t.includes("tesla") || t.includes("ford") || t.includes("chevrolet")) {
      return DEFAULT_BRANDS.filter(b => b.country === "USA" || ["tesla", "ford", "chevrolet"].includes(b.id));
    }
    if (t.includes("japanese") || t.includes("toyota")) {
      return DEFAULT_BRANDS.filter(b => b.country === "Japan" || b.id === "toyota");
    }
    return brands;
  }, [brands, title]);

  return (
    <div className="my-4 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/50 p-5 shadow-card max-w-2xl">
      <div className="flex items-center gap-2.5 mb-3 pb-3 border-b border-slate-100">
        <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
          <Compass className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 font-mono">
            FastMCP Brand Catalog Discovery
          </div>
          <h4 className="text-sm font-bold text-slate-900 font-display">{title}</h4>
        </div>
      </div>

      {subtitle && (
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">{subtitle}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {displayBrands.map((b) => (
          <div
            key={b.id}
            onClick={() => onSelectBrand?.(b.name)}
            className="group relative rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs hover:border-blue-500 hover:shadow-md hover:shadow-blue-500/10 transition-all cursor-pointer flex flex-col justify-between h-full min-h-[160px]"
          >
            <div>
              {/* Row 1: Logo (Left) & Badge (Right) */}
              <div className="flex items-center justify-between mb-2.5">
                <div className="w-10 h-10 rounded-xl border border-slate-200/70 bg-slate-50/80 p-2 flex items-center justify-center shrink-0 shadow-2xs group-hover:border-blue-300 group-hover:bg-blue-50/50 transition-colors">
                  <BrandLogo brandName={b.name} logoUrl={b.logoUrl} size="md" />
                </div>
                {b.badge && (
                  <span className="text-[9px] font-semibold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-full border border-blue-200/60 shrink-0">
                    {b.badge}
                  </span>
                )}
              </div>

              {/* Row 2: Brand Name + Country */}
              <div className="mb-1.5">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <h5 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors font-display leading-tight">
                    {b.name}
                  </h5>
                  {b.country && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      • {b.country}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 3: Description */}
              <p className="text-[11px] text-slate-500 line-clamp-2 mb-3 leading-snug">
                {b.description}
              </p>
            </div>

            {/* Row 4: Footer */}
            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[10px] mt-auto">
              <span className="font-mono text-slate-400">
                {b.modelCount ? `${b.modelCount} Trims` : "FastMCP Connected"}
              </span>
              <span className="font-bold text-blue-600 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                Explore <ChevronRight className="w-3 h-3" />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onSelectBrand?.("All Brands")}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Explore All Brands (3,301 Master Trims)</span>
        </button>
      </div>
    </div>
  );
};

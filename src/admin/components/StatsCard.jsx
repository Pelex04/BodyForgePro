export const StatsCard = ({ icon: Icon, title, value, subtitle, color }) => (
  <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800 hover:border-red-500/50 transition-all">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-lg bg-${color}-500/20`}>
        <Icon className={`w-6 h-6 text-${color}-500`} />
      </div>
    </div>
    <h3 className="text-3xl font-black text-white mb-1">{value}</h3>
    <p className="text-gray-400 text-sm font-bold uppercase tracking-wider">{title}</p>
    {subtitle && <p className="text-xs text-gray-500 mt-2">{subtitle}</p>}
  </div>
);

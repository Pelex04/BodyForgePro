export const Hero = ({ onJoinClick }) => {
  return (
    <section
      id="home"
      className="relative h-screen flex items-center justify-center text-center px-4 mt-16"
      style={{
        backgroundImage:
          "url(https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1920&q=80)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/60 to-black/70"></div>
      <div className="relative z-10 max-w-4xl">
        <h1 className="text-5xl md:text-7xl font-black uppercase mb-6 text-white leading-tight tracking-wide">
          FORGE YOUR STRENGTH.
          <br />
          OWN YOUR POTENTIAL.
        </h1>
        <p className="text-lg md:text-xl mb-8 text-gray-200 max-w-2xl mx-auto">
          Transform your body and mind with expert training, cutting-edge
          equipment, and a community that pushes you to be your best.
        </p>
        <button
          onClick={onJoinClick}
          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-12 py-4 rounded-lg font-bold text-sm uppercase tracking-widest transition-all hover:scale-105 shadow-lg shadow-red-500/50"
        >
          START YOUR JOURNEY
        </button>
      </div>
    </section>
  );
};

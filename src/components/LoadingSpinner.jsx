export const LoadingSpinner = ({ size = "md" }) => {
  const sizes = { sm: "w-5 h-5", md: "w-8 h-8", lg: "w-12 h-12" };
  return (
    <div className="flex items-center justify-center w-full h-full">
      <div
        className={[
          sizes[size],
          "border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin",
        ].join(" ")}
      />
    </div>
  );
};

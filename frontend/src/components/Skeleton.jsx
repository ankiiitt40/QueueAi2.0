
/**
 * Reusable Skeleton Loader component with premium pulse animation
 */
const Skeleton = ({ className, circle = false }) => {
  return (
    <div 
      className={`bg-white/5 animate-pulse ${circle ? 'rounded-full' : 'rounded-xl'} ${className}`}
    />
  );
};

export default Skeleton;

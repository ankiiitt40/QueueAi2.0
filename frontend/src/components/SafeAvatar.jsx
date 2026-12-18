import { useState } from 'react';

const SafeAvatar = ({ seed, className = "", alt = "avatar" }) => {
  const [error, setError] = useState(false);
  const fallbackUrl = `https://ui-avatars.com/api/?name=${seed || 'Q'}&background=4a3728&color=fff&bold=true`;
  const primaryUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

  return (
    <div className={`overflow-hidden ${className}`}>
      <img 
        src={error ? fallbackUrl : primaryUrl} 
        alt={alt}
        onError={() => setError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export default SafeAvatar;

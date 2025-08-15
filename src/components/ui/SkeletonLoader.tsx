import React from 'react';

interface SkeletonLoaderProps {
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  className = '',
  variant = 'rectangular',
  width,
  height,
  lines = 1,
}) => {
  const baseClasses = 'animate-pulse bg-neutral-200 rounded';
  
  const getVariantClasses = () => {
    switch (variant) {
      case 'text':
        return 'h-4 rounded';
      case 'circular':
        return 'rounded-full';
      case 'rectangular':
      default:
        return 'rounded-lg';
    }
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  if (variant === 'text' && lines > 1) {
    return (
      <div className={className}>
        {Array.from({ length: lines }, (_, index) => (
          <div
            key={index}
            className={`${baseClasses} ${getVariantClasses()} ${
              index < lines - 1 ? 'mb-2' : ''
            }`}
            style={{
              ...style,
              width: index === lines - 1 ? '75%' : '100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`${baseClasses} ${getVariantClasses()} ${className}`}
      style={style}
    />
  );
};

// Predefined skeleton components for common use cases
export const CardSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 ${className}`}>
    <div className="flex items-center space-x-3 mb-4">
      <SkeletonLoader variant="circular" width={40} height={40} />
      <div className="flex-1">
        <SkeletonLoader variant="text" width="60%" className="mb-2" />
        <SkeletonLoader variant="text" width="40%" />
      </div>
    </div>
    <SkeletonLoader variant="text" lines={3} className="mb-4" />
    <SkeletonLoader variant="rectangular" height={200} />
  </div>
);

export const ListSkeleton: React.FC<{ items?: number; className?: string }> = ({ 
  items = 5, 
  className = '' 
}) => (
  <div className={className}>
    {Array.from({ length: items }, (_, index) => (
      <div key={index} className="flex items-center space-x-3 p-4 border-b border-neutral-100 last:border-b-0">
        <SkeletonLoader variant="circular" width={32} height={32} />
        <div className="flex-1">
          <SkeletonLoader variant="text" width="70%" className="mb-1" />
          <SkeletonLoader variant="text" width="40%" />
        </div>
        <SkeletonLoader variant="rectangular" width={60} height={24} />
      </div>
    ))}
  </div>
);

export const MetricsSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 ${className}`}>
    {Array.from({ length: 4 }, (_, index) => (
      <div key={index} className="bg-white rounded-xl p-6 shadow-soft border border-neutral-100">
        <div className="flex items-center justify-between mb-4">
          <SkeletonLoader variant="circular" width={40} height={40} />
          <SkeletonLoader variant="text" width={60} />
        </div>
        <SkeletonLoader variant="text" width="80%" className="mb-2" />
        <SkeletonLoader variant="text" width="60%" />
      </div>
    ))}
  </div>
);

export default SkeletonLoader;
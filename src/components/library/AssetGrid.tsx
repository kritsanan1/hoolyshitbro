import { FileText, Image, Video, File, MoreHorizontal, Download, Star } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Asset } from '../../types/api';

interface AssetGridProps {
  assets: Asset[];
}

const AssetGrid = ({ assets }: AssetGridProps) => {
  const handleDownload = (asset: Asset) => {
    console.log('Downloading asset:', asset.name);
    window.open(asset.url, '_blank');
  };

  const handleStar = (assetId: string) => {
    console.log('Toggling star for asset:', assetId);
  };

  const getTypeIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-8 h-8 text-soft-emerald" />;
    if (type.startsWith('video/')) return <Video className="w-8 h-8 text-dusty-purple" />;
    if (type.startsWith('application/pdf')) return <FileText className="w-8 h-8 text-warm-blue" />;
    return <File className="w-8 h-8 text-neutral-500" />;
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  if (assets.length === 0) {
    return (
      <div className="text-center py-16 bg-neutral-50 rounded-2xl">
        <p className="text-neutral-600">No assets found.</p>
        <p className="text-sm text-neutral-500 mt-2">Upload your first asset to see it here.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {assets.map((asset) => (
        <div
          key={asset.id}
          className="bg-white rounded-xl border border-neutral-200 hover:border-neutral-300 transition-all duration-200 hover:shadow-soft group overflow-hidden"
        >
          <div className="aspect-video bg-neutral-50 flex items-center justify-center relative overflow-hidden">
            {asset.type.startsWith('image/') ? (
              <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
            ) : (
              <div className="flex items-center justify-center">{getTypeIcon(asset.type)}</div>
            )}
            
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => handleDownload(asset)}
                  className="p-2 bg-white/90 rounded-lg hover:bg-white transition-colors duration-200"
                >
                  <Download className="w-4 h-4 text-neutral-700" />
                </button>
                <button 
                  onClick={() => handleStar(asset.id)}
                  className="p-2 bg-white/90 rounded-lg hover:bg-white transition-colors duration-200"
                >
                  <Star className="w-4 h-4 text-neutral-700" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-medium text-neutral-900 text-sm line-clamp-2 flex-1" title={asset.name}>
                {asset.name}
              </h3>
              <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 hover:bg-neutral-100 rounded-lg ml-2">
                <MoreHorizontal className="w-4 h-4 text-neutral-500" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{formatBytes(asset.size)}</span>
              <span>{formatDistanceToNow(new Date(asset.created_at), { addSuffix: true })}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AssetGrid;
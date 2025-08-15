import { FileText, Image, Video, File, MoreHorizontal, Download, Star, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { Asset } from '../../types/api';

interface AssetListProps {
  assets: Asset[];
}

const AssetList = ({ assets }: AssetListProps) => {
  const getTypeIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-5 h-5 text-soft-emerald" />;
    if (type.startsWith('video/')) return <Video className="w-5 h-5 text-dusty-purple" />;
    if (type.startsWith('application/pdf')) return <FileText className="w-5 h-5 text-warm-blue" />;
    return <File className="w-5 h-5 text-neutral-500" />;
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
    <div className="bg-white rounded-2xl shadow-soft border border-neutral-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50">
        <div className="grid grid-cols-12 gap-4 text-sm font-medium text-neutral-600">
          <div className="col-span-6">Name</div>
          <div className="col-span-2">Size</div>
          <div className="col-span-3">Date Added</div>
          <div className="col-span-1"></div>
        </div>
      </div>

      <div className="divide-y divide-neutral-100">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="px-6 py-4 hover:bg-neutral-50 transition-colors duration-200 group"
          >
            <div className="grid grid-cols-12 gap-4 items-center">
              <div className="col-span-6 flex items-center space-x-3">
                {getTypeIcon(asset.type)}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-neutral-900 truncate" title={asset.name}>
                    {asset.name}
                  </div>
                </div>
              </div>
              
              <div className="col-span-2 text-sm text-neutral-600">{formatBytes(asset.size)}</div>
              
              <div className="col-span-3 text-sm text-neutral-600 flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>{format(new Date(asset.created_at), 'MMM d, yyyy')}</span>
              </div>
              
              <div className="col-span-1 flex items-center justify-end space-x-1">
                <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 hover:bg-neutral-200 rounded-lg">
                  <Download className="w-4 h-4 text-neutral-500" />
                </button>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 hover:bg-neutral-200 rounded-lg">
                  <Star className="w-4 h-4 text-neutral-500" />
                </button>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 hover:bg-neutral-200 rounded-lg">
                  <MoreHorizontal className="w-4 h-4 text-neutral-500" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AssetList;
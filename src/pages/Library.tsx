import { useState, useEffect } from 'react';
import { Search, Filter, Grid3X3, List, Loader2 } from 'lucide-react';
import AssetGrid from '../components/library/AssetGrid';
import AssetList from '../components/library/AssetList';
import FolderTree from '../components/library/FolderTree';
import AssetUploader from '../components/library/AssetUploader';
import ErrorMessage from '../components/ui/ErrorMessage';
import { supabase } from '../integrations/supabase/client';
import { Asset } from '../types/api';

const Library = () => {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAssets = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('assets')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setAssets(data || []);
    } catch (err: any) {
      console.error('Error fetching assets:', err);
      setError('Failed to load your assets. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filteredAssets = assets.filter(asset =>
    asset.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Content Library</h1>
          <p className="text-neutral-600">Organize and manage your content assets</p>
        </div>
      </div>

      {/* Uploader */}
      <AssetUploader onUploadComplete={fetchAssets} />

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-4 h-4" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search assets..."
                className="w-full pl-10 pr-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
              />
            </div>
            
            <button className="px-4 py-3 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200 flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <span>Filters</span>
            </button>
          </div>

          <div className="flex bg-neutral-100 rounded-xl p-1 ml-4">
            <button
              onClick={() => setView('grid')}
              className={`p-2 rounded-lg transition-all duration-200 ${
                view === 'grid' ? 'bg-white shadow-soft' : 'hover:bg-neutral-200'
              }`}
            >
              <Grid3X3 className="w-4 h-4 text-neutral-600" />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 rounded-lg transition-all duration-200 ${
                view === 'list' ? 'bg-white shadow-soft' : 'hover:bg-neutral-200'
              }`}
            >
              <List className="w-4 h-4 text-neutral-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <FolderTree />
        </div>
        
        <div className="lg:col-span-3">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-sage" />
            </div>
          ) : error ? (
            <ErrorMessage message={error} onRetry={fetchAssets} />
          ) : (
            view === 'grid' ? <AssetGrid assets={filteredAssets} /> : <AssetList assets={filteredAssets} />
          )}
        </div>
      </div>
    </div>
  );
};

export default Library;
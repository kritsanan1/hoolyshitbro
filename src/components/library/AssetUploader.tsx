import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../../integrations/supabase/client';
import { useAuth } from '../../contexts/AuthContext';

interface AssetUploaderProps {
  onUploadComplete: () => void;
}

const AssetUploader = ({ onUploadComplete }: AssetUploaderProps) => {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = async (acceptedFiles: File[]) => {
    if (!user) {
      setError('You must be logged in to upload files.');
      return;
    }
    if (acceptedFiles.length === 0) return;

    setUploading(true);
    setError(null);

    const file = acceptedFiles[0];
    const filePath = `${user.id}/${Date.now()}-${file.name}`;

    try {
      // 1. Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Get public URL for the uploaded file
      const { data: urlData } = supabase.storage
        .from('assets')
        .getPublicUrl(filePath);

      if (!urlData) throw new Error('Could not get public URL for the asset.');

      // 3. Insert asset metadata into the database
      const { error: dbError } = await supabase.from('assets').insert({
        user_id: user.id,
        name: file.name,
        type: file.type,
        size: file.size,
        file_path: filePath,
        url: urlData.publicUrl,
      });

      if (dbError) throw dbError;

      onUploadComplete();
    } catch (err: any) {
      console.error('Error uploading asset:', err);
      setError(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'image/*': ['.jpeg', '.png', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.webm'],
    },
  });

  return (
    <div className="mb-8">
      <div
        {...getRootProps()}
        className={`p-8 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-colors duration-200 ${
          isDragActive ? 'border-sage bg-sage/5' : 'border-neutral-300 hover:border-sage'
        }`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-sage mb-3" />
            <p className="text-neutral-600">Uploading...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center">
            <UploadCloud className="w-8 h-8 text-neutral-400 mb-3" />
            <p className="font-medium text-neutral-700 mb-1">
              {isDragActive ? 'Drop the file here' : 'Click to upload or drag and drop'}
            </p>
            <p className="text-sm text-neutral-500">Images or Videos (Max 50MB)</p>
          </div>
        )}
      </div>
      {error && (
        <div className="mt-4 flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}
    </div>
  );
};

export default AssetUploader;
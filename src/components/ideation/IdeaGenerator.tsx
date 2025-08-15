import { useState } from 'react';
import { Lightbulb, Loader2 } from 'lucide-react';
import { supabase } from '../../integrations/supabase/client';

interface Idea {
  title: string;
  content: string;
}

interface IdeaGeneratorProps {
  onIdeasGenerated: (ideas: Idea[]) => void;
}

const IdeaGenerator = ({ onIdeasGenerated }: IdeaGeneratorProps) => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke('gemini-generate-ideas', {
        body: { topic },
      });

      if (invokeError) throw invokeError;
      if (data.error) throw new Error(data.error);
      
      onIdeasGenerated(data.ideas || []);

    } catch (err: any) {
      console.error('Error generating ideas:', err);
      setError('Failed to generate ideas. Please ensure your Gemini API key is set correctly and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 mb-8">
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-10 h-10 bg-warm-amber/10 rounded-xl flex items-center justify-center">
          <Lightbulb className="w-5 h-5 text-warm-amber" />
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">AI Idea Generator</h2>
      </div>
      <p className="text-neutral-600 mb-4">
        Enter a topic, and our AI will generate social media post ideas for you.
      </p>
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., The future of remote work"
          className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
        />
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full sm:w-auto bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center justify-center space-x-2 shadow-soft disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <span>Generate Ideas</span>
          )}
        </button>
      </div>
      {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
    </div>
  );
};

export default IdeaGenerator;
import { useNavigate } from 'react-router-dom';
import { PenTool, Lightbulb } from 'lucide-react';

interface Idea {
  title: string;
  content: string;
}

interface IdeaBoardProps {
  ideas: Idea[];
}

const IdeaBoard = ({ ideas }: IdeaBoardProps) => {
  const navigate = useNavigate();

  const handleUseIdea = (content: string) => {
    navigate('/social', { state: { newPostContent: content } });
  };

  if (ideas.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 text-center min-h-[400px] flex flex-col items-center justify-center">
        <Lightbulb className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-neutral-900 mb-2">Your Ideas Will Appear Here</h2>
        <p className="text-neutral-600 max-w-sm">
          Use the AI Idea Generator above to brainstorm content for your social media channels.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
      <h2 className="text-lg font-semibold text-neutral-900 mb-6">Generated Ideas</h2>
      <div className="space-y-4">
        {ideas.map((idea, index) => (
          <div
            key={index}
            className="p-4 border border-neutral-200 rounded-xl hover:border-neutral-300 transition-all duration-200 hover:shadow-soft group"
          >
            <h3 className="font-semibold text-neutral-900 mb-2 group-hover:text-sage transition-colors duration-200">
              {idea.title}
            </h3>
            <p className="text-neutral-600 text-sm mb-4 whitespace-pre-wrap">
              {idea.content}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => handleUseIdea(idea.content)}
                className="bg-sage/10 text-sage px-4 py-2 rounded-xl font-medium hover:bg-sage/20 transition-colors duration-200 flex items-center space-x-2 text-sm"
              >
                <PenTool className="w-4 h-4" />
                <span>Use this idea</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default IdeaBoard;
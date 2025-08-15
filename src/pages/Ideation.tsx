import { useState } from 'react';
import IdeaBoard from '../components/ideation/IdeaBoard';
import IdeaGenerator from '../components/ideation/IdeaGenerator';
import TopicClusters from '../components/ideation/TopicClusters';

interface Idea {
  title: string;
  content: string;
}

const Ideation = () => {
  const [ideas, setIdeas] = useState<Idea[]>([]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">Content Ideation</h1>
        <p className="text-sm sm:text-base text-neutral-600">Generate, organize, and develop your content ideas with AI</p>
      </div>

      {/* AI Idea Generator */}
      <IdeaGenerator onIdeasGenerated={setIdeas} />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2">
          <IdeaBoard ideas={ideas} />
        </div>
        <div className="mt-6 lg:mt-0">
          <TopicClusters />
        </div>
      </div>
    </div>
  );
};

export default Ideation;
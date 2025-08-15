/// <reference types="vitest/globals" />
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import IdeaGenerator from './IdeaGenerator';
import { supabase } from '../../integrations/supabase/client';

// Mock the entire supabase client
vi.mock('../../integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: vi.fn(),
    },
  },
}));

describe('IdeaGenerator', () => {
  const mockOnIdeasGenerated = vi.fn();

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();
  });

  test('renders correctly with initial state', () => {
    render(<IdeaGenerator onIdeasGenerated={mockOnIdeasGenerated} />);

    expect(screen.getByRole('heading', { name: /ai idea generator/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e.g., the future of remote work/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate ideas/i })).toBeInTheDocument();
    expect(screen.queryByText(/please enter a topic/i)).not.toBeInTheDocument();
  });

  test('shows error message if topic is empty on generate click', async () => {
    render(<IdeaGenerator onIdeasGenerated={mockOnIdeasGenerated} />);

    fireEvent.click(screen.getByRole('button', { name: /generate ideas/i }));

    await waitFor(() => {
      expect(screen.getByText(/please enter a topic/i)).toBeInTheDocument();
    });
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
    expect(mockOnIdeasGenerated).not.toHaveBeenCalled();
  });

  test('successfully generates ideas and calls onIdeasGenerated', async () => {
    const mockIdeas = [
      { title: 'Idea 1', content: 'Content for idea 1' },
      { title: 'Idea 2', content: 'Content for idea 2' },
    ];

    (supabase.functions.invoke as vi.Mock).mockResolvedValueOnce({
      data: { ideas: mockIdeas },
      error: null,
    });

    render(<IdeaGenerator onIdeasGenerated={mockOnIdeasGenerated} />);

    fireEvent.change(screen.getByPlaceholderText(/e.g., the future of remote work/i), {
      target: { value: 'Test Topic' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate ideas/i }));

    expect(screen.getByRole('button', { name: /generating.../i })).toBeDisabled();

    await waitFor(() => {
      expect(supabase.functions.invoke).toHaveBeenCalledWith('gemini-generate-ideas', {
        body: { topic: 'Test Topic' },
      });
    });

    await waitFor(() => {
      expect(mockOnIdeasGenerated).toHaveBeenCalledWith(mockIdeas);
    });

    expect(screen.getByRole('button', { name: /generate ideas/i })).toBeEnabled();
    expect(screen.queryByText(/failed to generate ideas/i)).not.toBeInTheDocument();
  });

  test('displays error message if idea generation fails', async () => {
    (supabase.functions.invoke as vi.Mock).mockResolvedValueOnce({
      data: null,
      error: { message: 'API key missing' },
    });

    render(<IdeaGenerator onIdeasGenerated={mockOnIdeasGenerated} />);

    fireEvent.change(screen.getByPlaceholderText(/e.g., the future of remote work/i), { // Corrected typo here
      target: { value: 'Test Topic' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate ideas/i }));

    await waitFor(() => {
      expect(screen.getByText(/failed to generate ideas\. please ensure your gemini api key is set correctly and try again\./i)).toBeInTheDocument();
    });
    expect(mockOnIdeasGenerated).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /generate ideas/i })).toBeEnabled();
  });

  test('displays error message if API returns an error object', async () => {
    (supabase.functions.invoke as vi.Mock).mockResolvedValueOnce({
      data: { error: 'Invalid input' },
      error: null,
    });

    render(<IdeaGenerator onIdeasGenerated={mockOnIdeasGenerated} />);

    fireEvent.change(screen.getByPlaceholderText(/e.g., the future of remote work/i), {
      target: { value: 'Test Topic' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate ideas/i }));

    await waitFor(() => {
      expect(screen.getByText(/failed to generate ideas\. please ensure your gemini api key is set correctly and try again\./i)).toBeInTheDocument();
    });
    expect(mockOnIdeasGenerated).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /generate ideas/i })).toBeEnabled();
  });
});
import { useState, useEffect } from "react";
import { useSubjectStore } from "../utils/subjectStore";
import { useAssistantStore } from "../utils/assistantStore";
import { AssistantResponse, AssistantMetadata } from "../types";
import { toast } from "sonner";

interface AssistantFormProps {
  assistant?: AssistantResponse;
  onSave: () => void;
  onCancel: () => void;
}

export function AssistantForm({ assistant, onSave, onCancel }: AssistantFormProps) {
  const { subjects } = useSubjectStore();
  const { createAssistant, updateAssistant } = useAssistantStore();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [subjectId, setSubjectId] = useState<string>("");
  const [model, setModel] = useState("gpt-4o");
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    if (assistant) {
      setName(assistant.name || "");
      setDescription(assistant.metadata?.description || "");
      setInstructions(assistant.instructions || "");
      setSubjectId(assistant.metadata?.subjectId || "");
      setModel(assistant.model || "gpt-4o");
    }
  }, [assistant]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (assistant) {
        // Update existing assistant
        const metadata: AssistantMetadata = {
          ...assistant.metadata,
          description: description || null,
          subjectId: subjectId || null
        };
        
        await updateAssistant(assistant.id, {
          name,
          instructions,
          model,
          metadata
        });
        toast.success("Assistant updated successfully");
      } else {
        // Create new assistant
        const metadata: AssistantMetadata = {};
        if (description) metadata.description = description;
        if (subjectId) metadata.subjectId = subjectId;
        
        const data = {
          name,
          instructions,
          model,
          metadata
        };
        
        await createAssistant(data);
        toast.success("Assistant created successfully");
      }
      
      onSave();
    } catch (error) {
      console.error("Error saving assistant:", error);
      toast.error("Failed to save assistant");
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
          Name *
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Assistant name"
          required
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
      
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of what this assistant does"
          rows={2}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
      
      <div>
        <label htmlFor="instructions" className="block text-sm font-medium text-gray-700 mb-1">
          Instructions *
        </label>
        <textarea
          id="instructions"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Detailed instructions for the assistant"
          required
          rows={4}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
      
      <div>
        <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-1">
          Model
        </label>
        <select
          id="model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        >
          <option value="gpt-4o">GPT-4o</option>
          <option value="gpt-4o-mini">GPT-4o Mini</option>
          <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
        </select>
      </div>
      
      <div>
        <label htmlFor="subjectId" className="block text-sm font-medium text-gray-700 mb-1">
          Subject
        </label>
        <select
          id="subjectId"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        >
          <option value="">-- No Subject --</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-gray-500">
          Link this assistant to a subject
        </p>
      </div>
      
      <div className="flex justify-end space-x-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading || !name || !instructions}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </>
          ) : (
            assistant ? "Update Assistant" : "Create Assistant"
          )}
        </button>
      </div>
    </form>
  );
}
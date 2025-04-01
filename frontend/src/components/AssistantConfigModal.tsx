import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSubjectStore } from "utils/subjectStore";
import { useAssistantStore } from "utils/assistantStore";
import { useToast } from "sonner";

interface AssistantConfigModalProps {
  subjectId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AssistantConfigModal({ subjectId, isOpen, onClose }: AssistantConfigModalProps) {
  const { toast } = useToast();
  const { subjects, linkAssistantToSubject } = useSubjectStore();
  const { createAssistant, updateAssistant, getAssistantById } = useAssistantStore();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const subject = subjects.find(s => s.id === subjectId);
  
  useEffect(() => {
    if (subjectId && subject?.assistantId) {
      // Load existing assistant data
      const loadAssistant = async () => {
        const assistant = await getAssistantById(subject.assistantId!);
        if (assistant) {
          setName(assistant.name);
          setDescription(assistant.description || "");
        }
      };
      loadAssistant();
    } else {
      // New assistant defaults
      setName(subject?.name ? `${subject.name} Assistant` : "");
      setDescription("");
    }
  }, [subjectId, subject]);
  
  const handleSave = async () => {
    if (!subjectId) return;
    
    setIsLoading(true);
    try {
      if (subject?.assistantId) {
        // Update existing assistant
        await updateAssistant(subject.assistantId, {
          name,
          description,
        });
        toast({
          title: "Assistant updated",
          description: "The assistant has been updated successfully",
        });
      } else {
        // Create new assistant
        const assistantId = await createAssistant({
          name,
          description,
          metadata: {
            subjectId,
          },
        });
        
        // Link assistant to subject
        await linkAssistantToSubject(subjectId, assistantId);
        
        toast({
          title: "Assistant created",
          description: "A new assistant has been created for this subject",
        });
      }
      onClose();
    } catch (error) {
      console.error("Error saving assistant:", error);
      toast({
        title: "Error",
        description: "Failed to save assistant",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {subject?.assistantId ? "Configure Assistant" : "Create New Assistant"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid gap-2">
            <label htmlFor="name" className="text-sm font-medium">Name</label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter assistant name"
            />
          </div>
          
          <div className="grid gap-2">
            <label htmlFor="description" className="text-sm font-medium">Description</label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this assistant do?"
              rows={3}
            />
          </div>
        </div>
        
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !name}>
            {isLoading ? "Saving..." : "Save Assistant"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
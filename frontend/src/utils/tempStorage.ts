/**
 * Temporary in-memory storage service to bypass Firebase Storage CORS issues
 * This mimics the Firebase Storage interface for easy integration and testing
 */

// Generate a unique ID without needing external dependencies
function generateId() {
  return `temp-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

// In-memory storage of files
interface StoredFile {
  id: string;
  data: File;
  url: string;
  path: string;
  metadata: any;
}

class TempStorageService {
  private files: Map<string, StoredFile> = new Map();

  // Create a storage reference - mimics Firebase's ref function
  ref(path: string) {
    return {
      // Mimics Firebase uploadBytesResumable function
      putFile: (file: File) => this.putFile(path, file),
      // Get download URL
      getDownloadURL: () => this.getDownloadURL(path),
      // Delete file
      delete: () => this.deleteFile(path)
    };
  }

  // Upload a file
  putFile(path: string, file: File) {
    const id = generateId();
    const fileId = `${path}/${id}`;
    
    // Create a local URL to the file that can be used in the app
    const url = URL.createObjectURL(file);
    
    // Store the file in memory
    this.files.set(fileId, {
      id,
      data: file,
      url,
      path,
      metadata: {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      }
    });

    // Return an object that mimics Firebase's UploadTask
    return {
      // Mimics Firebase's on function for tracking upload progress
      on: (event: string, 
          progressCallback: (snapshot: any) => void, 
          errorCallback: (error: any) => void, 
          completeCallback: () => void) => {
        
        // Simulate progress updates
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
          setTimeout(() => {
            progressCallback({
              bytesTransferred: (i / steps) * file.size,
              totalBytes: file.size,
              state: i < steps ? 'running' : 'success'
            });
            
            // When done, call complete callback
            if (i === steps) {
              completeCallback();
            }
          }, i * 100); // Simulate upload taking 1 second total
        }
        
        // Return an unsubscribe function
        return () => console.log('Upload canceled');
      },
      // Create a snapshot property that mimics Firebase's snapshot
      snapshot: {
        ref: {
          fullPath: fileId
        }
      }
    };
  }

  // Get a download URL for a file
  getDownloadURL(path: string) {
    // Find the file with the matching path
    for (const [fileId, file] of this.files.entries()) {
      if (fileId.startsWith(path)) {
        return Promise.resolve(file.url);
      }
    }
    return Promise.reject(new Error(`File not found at path: ${path}`));
  }

  // Delete a file
  deleteFile(path: string) {
    // Find and delete the file with the matching path
    for (const [fileId, file] of this.files.entries()) {
      if (fileId.startsWith(path)) {
        // Revoke the object URL to free memory
        URL.revokeObjectURL(file.url);
        // Remove from our map
        this.files.delete(fileId);
        return Promise.resolve();
      }
    }
    return Promise.reject(new Error(`File not found at path: ${path}`));
  }
}

// Create a single instance to use throughout the app
export const tempStorage = new TempStorageService();

// Mock implementations of Firebase Storage functions
export const ref = (path: string) => tempStorage.ref(path);
export const uploadBytesResumable = (ref: any, file: File) => ref.putFile(file);
export const getDownloadURL = (ref: any) => {
  if (typeof ref.getDownloadURL === 'function') {
    return ref.getDownloadURL();
  }
  return Promise.resolve(`https://example.com/mock-file-url-${Date.now()}`);
};
export const deleteObject = (ref: any) => {
  if (typeof ref.delete === 'function') {
    return ref.delete();
  }
  return Promise.resolve();
};

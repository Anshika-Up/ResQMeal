import React, { useState, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  AlertTriangle, 
  X, 
  Upload, 
  FileImage,
  Send
} from 'lucide-react';

const ReportModal = ({ isOpen, onClose, targetUser, targetName, donationId }) => {
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    
    // Check max files
    if (images.length + files.length > 3) {
      toast.error('You can only upload up to 3 evidence photos');
      return;
    }

    const newImages = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));

    setImages([...images, ...newImages]);
  };

  const removeImage = (index) => {
    const newImages = [...images];
    URL.revokeObjectURL(newImages[index].preview);
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!description.trim()) {
      return toast.error('Please provide a detailed description of the issue');
    }

    if (images.length === 0) {
      return toast.error('Please upload at least one piece of photo evidence');
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('reportedUser', targetUser);
      if (donationId) {
        formData.append('donationId', donationId);
      }
      formData.append('description', description);
      
      images.forEach(img => {
        formData.append('proofImages', img.file);
      });

      await axios.post('/api/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Report successfully submitted to Super Admin for review');
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit report');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 my-8">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 bg-rose-50 dark:bg-rose-500/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-500" />
            </div>
            <div>
              <h3 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">Report Donor</h3>
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Escalating to Super Admin</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              You are officially filing a report against <span className="font-black text-slate-900 dark:text-white">{targetName}</span>. 
              This will be permanently logged and reviewed by the Super Admin for potential platform suspension.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Description of the Incident *</label>
            <textarea 
              rows="4"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Food was completely spoiled, Donor provided fake address, Donor was abusive..."
              className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-medium outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Photo Evidence *</label>
              <span className="text-xs font-bold text-slate-400">{images.length} / 3</span>
            </div>
            
            <div className="grid grid-cols-3 gap-3 mb-3">
              {images.map((img, idx) => (
                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 group">
                  <img src={img.preview} alt="Evidence" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button type="button" onClick={() => removeImage(idx)} className="p-2 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              
              {images.length < 3 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-rose-400 dark:hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex flex-col items-center justify-center gap-2 transition-colors text-slate-400 hover:text-rose-500"
                >
                  <Upload className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Upload</span>
                </button>
              )}
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              multiple 
              accept="image/*" 
              className="hidden" 
            />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Upload up to 3 photos clearly showing the spoiled food or relevant evidence.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-5 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting} 
              className="px-6 py-2.5 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors flex items-center gap-2 shadow-lg shadow-rose-600/20"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit Official Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;

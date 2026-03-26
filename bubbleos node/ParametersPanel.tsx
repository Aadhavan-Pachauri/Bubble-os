/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useEffect, useState} from 'react';
import { History, Workflow } from 'lucide-react';

interface ParametersPanelProps {
  currentLength: number;
  onUpdateHistoryLength: (newLength: number) => void; // Renamed for clarity
  onClosePanel: () => void;
  isStatefulnessEnabled: boolean;
  onSetStatefulness: (enabled: boolean) => void; // Changed to accept a boolean
}

export const ParametersPanel: React.FC<ParametersPanelProps> = ({
  currentLength,
  onUpdateHistoryLength,
  onClosePanel,
  isStatefulnessEnabled,
  onSetStatefulness,
}) => {
  // Local state for pending changes
  const [localHistoryLengthInput, setLocalHistoryLengthInput] =
    useState<string>(currentLength.toString());
  const [localStatefulnessChecked, setLocalStatefulnessChecked] =
    useState<boolean>(isStatefulnessEnabled);

  // Update local state if props change (e.g., panel re-opened)
  useEffect(() => {
    setLocalHistoryLengthInput(currentLength.toString());
  }, [currentLength]);

  useEffect(() => {
    setLocalStatefulnessChecked(isStatefulnessEnabled);
  }, [isStatefulnessEnabled]);

  const handleHistoryLengthInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setLocalHistoryLengthInput(event.target.value);
  };

  const handleStatefulnessCheckboxChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setLocalStatefulnessChecked(event.target.checked);
  };

  const handleApplyParameters = () => {
    // Apply history length
    const newLength = parseInt(localHistoryLengthInput, 10);
    if (!isNaN(newLength) && newLength >= 0 && newLength <= 10) {
      onUpdateHistoryLength(newLength);
    } else {
      alert('Please enter a number between 0 and 10 for history length.');
      setLocalHistoryLengthInput(currentLength.toString()); // Revert local input to original prop on error
      return; // Do not proceed to close if there's an error
    }

    // Apply statefulness if it has changed
    if (localStatefulnessChecked !== isStatefulnessEnabled) {
      onSetStatefulness(localStatefulnessChecked);
    }

    onClosePanel(); // Close the panel after applying settings
  };

  const handleClose = () => {
    // Reset local state to reflect original props before closing, ensuring no pending changes carry over visually if panel is quickly reopened
    setLocalHistoryLengthInput(currentLength.toString());
    setLocalStatefulnessChecked(isStatefulnessEnabled);
    onClosePanel();
  };

  return (
    <div className="p-8 bg-gray-50 h-full flex flex-col items-start text-gray-800">
      <h2 className="text-2xl font-bold mb-8 text-gray-800">Parameters</h2>
      
      {/* Interaction History Row */}
      <div className="w-full max-w-lg mb-8">
        <div className="flex items-center gap-3 mb-2">
          <History className="w-5 h-5 text-gray-500" />
          <label
            htmlFor="maxHistoryLengthInput"
            className="llm-label whitespace-nowrap text-base">
            Max History Length
          </label>
        </div>
        <input
          type="number"
          id="maxHistoryLengthInput"
          value={localHistoryLengthInput}
          onChange={handleHistoryLengthInputChange}
          min="0"
          max="10"
          className="llm-input flex-grow"
          aria-describedby="historyLengthHelpText"
        />
        <p id="historyLengthHelpText" className="text-sm text-gray-500 mt-2">
          Number of past interactions to send to the model (0-10).
        </p>
      </div>

      {/* Statefulness Row */}
      <div className="w-full max-w-lg mb-10">
        <div className="flex items-center gap-3 mb-2">
           <Workflow className="w-5 h-5 text-gray-500" />
           <label
            htmlFor="statefulnessCheckbox"
            className="llm-label whitespace-nowrap text-base">
            Enable Statefulness
          </label>
        </div>
        <div className="flex items-center p-3 bg-white rounded-lg border border-gray-300">
          <input
            type="checkbox"
            id="statefulnessCheckbox"
            checked={localStatefulnessChecked}
            onChange={handleStatefulnessCheckboxChange}
            className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
            aria-describedby="statefulnessHelpText"
          />
          <span id="statefulnessHelpText" className="text-sm text-gray-600 ml-3">
            Cache and reuse generated content for the same interaction paths.
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-auto w-full max-w-lg flex justify-start gap-3">
        <button
          onClick={handleApplyParameters}
          className="llm-button"
          aria-label="Apply all parameter settings and close">
          Apply & Close
        </button>
        <button
          onClick={handleClose}
          className="llm-button bg-gray-500 hover:bg-gray-600 active:bg-gray-700"
          aria-label="Close parameters panel without applying current changes">
          Cancel
        </button>
      </div>
    </div>
  );
};

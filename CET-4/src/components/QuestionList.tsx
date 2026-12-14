import { Check, CheckCircle2, X, XCircle } from 'lucide-react';
import type { ChoiceQuestion } from '../types';

interface QuestionListProps {
  questions: ChoiceQuestion[];
  answers: (number | null)[];
  submitted: boolean;
  onSelect: (questionIndex: number, optionIndex: number) => void;
  idPrefix?: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function QuestionList({
  questions,
  answers,
  submitted,
  onSelect,
  idPrefix = 'question',
}: QuestionListProps) {
  return (
    <div className="question-list">
      {questions.map((question, questionIndex) => {
        const selected = answers[questionIndex];
        const isCorrect = submitted && selected === question.answer;
        const stateClass = submitted
          ? isCorrect
            ? 'is-correct'
            : 'is-wrong'
          : '';
        const promptId = `${idPrefix}-${question.id}-stem`;
        return (
          <article
            key={question.id}
            className={`question-card ${stateClass}`}
            data-testid={`question-${question.id}`}
          >
            <div className="question-head">
              <span className="question-index" aria-hidden>
                {String(questionIndex + 1).padStart(2, '0')}
              </span>
              <p className="question-stem" id={promptId}>
                {question.stem}
              </p>
              {submitted &&
                (isCorrect ? (
                  <CheckCircle2
                    className="question-status question-status--ok"
                    size={20}
                    aria-label="回答正确"
                  />
                ) : (
                  <XCircle
                    className="question-status question-status--bad"
                    size={20}
                    aria-label="回答错误"
                  />
                ))}
            </div>
            <div
              className="question-options"
              role="group"
              aria-labelledby={promptId}
            >
              {question.options.map((option, optionIndex) => {
                const isSelected = selected === optionIndex;
                const isAnswer = submitted && optionIndex === question.answer;
                const isWrongPick =
                  submitted && isSelected && optionIndex !== question.answer;
                const classes = [
                  'option-btn',
                  isSelected ? 'is-selected' : '',
                  isAnswer ? 'is-answer' : '',
                  isWrongPick ? 'is-wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    className={classes}
                    disabled={submitted}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(questionIndex, optionIndex)}
                    data-testid={`option-${question.id}-${optionIndex}`}
                  >
                    <span className="option-letter">
                      {LETTERS[optionIndex] ?? optionIndex + 1}
                    </span>
                    <span className="option-text">{option}</span>
                    {isAnswer && (
                      <Check size={16} className="option-mark" aria-hidden />
                    )}
                    {isWrongPick && (
                      <X size={16} className="option-mark" aria-hidden />
                    )}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <div
                className="question-explanation"
                data-testid={`explanation-${question.id}`}
              >
                <div className="explanation-head">
                  <span
                    className={`explanation-tag ${
                      isCorrect ? 'is-ok' : 'is-bad'
                    }`}
                  >
                    {isCorrect ? '答对了' : '再想一想'}
                  </span>
                  {!isCorrect && (
                    <span className="explanation-answer">
                      正确答案 {LETTERS[question.answer] ?? question.answer + 1}
                    </span>
                  )}
                </div>
                <p>{question.explanation}</p>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

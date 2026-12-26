import { EditorFieldValue } from './models/'

export interface EvaluationContext {
  globals: Record<string, object>
}

export type ExpressionEvaluator = (
  context: EvaluationContext
) => EditorFieldValue

const TOKEN_FUNCTION_CALL_START = '('
const TOKEN_FUNCTION_CALL_END = ')'
const TOKEN_PROPERTY_ACCESS = '.'
const TOKEN_OPERATOR_TERNARY_FIRST = '?'
const TOKEN_OPERATOR_TERNARY_SECOND = ':'
const TOKEN_OPERATOR_LOGICAL = ['==', '!=']
const TOKEN_STRING_LITERAL = ["'", '"']
const TOKEN_GROUP_START = '('
const TOKEN_GROUP_END = ')'
const TOKEN_OPERATOR_BOOLEAN = ['&&', '||']
const TOKEN_OPERATOR_NOT = '!'

// See https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Operator_precedence
const OPERATORS_BY_PRECEDENCE: string[][] = [
  [TOKEN_OPERATOR_TERNARY_FIRST, TOKEN_OPERATOR_TERNARY_SECOND],
  TOKEN_OPERATOR_BOOLEAN,
  [TOKEN_OPERATOR_NOT],
  TOKEN_OPERATOR_LOGICAL,
]
const ALL_OPERATORS = OPERATORS_BY_PRECEDENCE.flat()

export interface CompilationContext {
  errors: string[]
}

export function isExpression(input: unknown): boolean {
  return typeof input === 'string' && /^\${.*}$/.test(input)
}

function readNext(input: string, start: number, length = 1): string {
  return input.substring(start, start + length)
}

/**
 * Will continue looking until an operator is found at the same depth level
 */
function readUntilNextOperator(
  input: string,
  start: number,
  currentOperator: string
): string {
  let pos = start
  let result = ''
  let depth = 0
  while (pos < input.length) {
    const isOperator = ALL_OPERATORS.some(
      (token) => readNext(input, pos, token.length) === token
    )
    if (isOperator && depth === 0) {
      const operatorPrecedence = OPERATORS_BY_PRECEDENCE.findIndex((tokens) =>
        tokens.some((token) => readNext(input, pos, token.length) === token)
      )
      const currentPrecedence =
        OPERATORS_BY_PRECEDENCE.findIndex((tokens) =>
          tokens.some((token) => currentOperator === token)
        ) ?? -1
      // the new operator has a lower precedence than the current one: we stop here
      if (operatorPrecedence < currentPrecedence) {
        return result
      }
    }
    if (input[pos] === TOKEN_GROUP_START) {
      depth++
    } else if (input[pos] === TOKEN_GROUP_END) {
      depth--
    }
    if (depth < 0) {
      return result
    }
    result += input[pos]
    pos++
  }
  return result
}

/**
 * Will look for a specific character or string situated at the same depth level!
 * Returns null if nothing found
 */
function readUntil(input: string, start: number, char: string): string | null {
  let pos = start
  let result = ''
  let depth = 0
  while (pos < input.length) {
    if (depth === 0 && readNext(input, pos, char.length) === char) {
      return result
    }
    if (input[pos] === TOKEN_GROUP_START) {
      depth++
    } else if (input[pos] === TOKEN_GROUP_END) {
      depth--
    }
    if (depth < 0) {
      return null
    }
    result += input[pos]
    pos++
  }
  return null
}

function getFunctionEvaluator(
  functionName: string,
  context: CompilationContext
): ExpressionEvaluator {
  switch (functionName) {
    case 'dateNow':
      return () => new Date()
    default:
      context.errors.push(`Unknown function: ${functionName}`)
      return () => undefined
  }
}

/**
 * This evaluates an expression using a very light subset of Javascript.
 *
 * Things allowed in expressions are:
 * - comparing values with == and !=
 * - ternary comparisons with a ? b : c
 * - grouping with (...)
 * - functions: for now only dateNow() is supported and returns a timestamp
 * - access to globals such as record.type
 *
 * Expressions are turned into an evaluator that can be called with a context containing the globals.
 * Expressions can return any primitive Javascript type
 * Valid expressions should always be enclosed in ${...}
 */
export function evaluate(expression: string): {
  evaluator: ExpressionEvaluator
  errors: string[]
} {
  if (!/^\${.*}$/.test(expression)) {
    throw new Error('Malformed expression: missing ${} enclosure')
  }
  const context = {
    errors: [],
  }
  const trimmedExpression = expression.slice(2, -1)
  return evaluateInternal(trimmedExpression, context)
}

interface ParserState {
  expression: string
  pos: number
  symbol: string | null
  evaluator: ExpressionEvaluator
  context: CompilationContext
}

/**
 * A rule reads one element at the current position. It returns:
 * - `false` if this position is not for it: the next rule is tried
 * - `true` if it did read something: parsing goes on from the new position
 * - an error message: parsing stops there
 */
type ParserRule = (state: ParserState) => boolean | string

const LETTER = /[a-zA-Z]/
const DIGIT = /[0-9]/

const startsWith = ({ expression, pos }: ParserState, token: string) =>
  readNext(expression, pos, token.length) === token

function readWhile(state: ParserState, pattern: RegExp): string {
  const start = state.pos
  while (
    state.pos < state.expression.length &&
    pattern.test(readNext(state.expression, state.pos))
  ) {
    state.pos++
  }
  return state.expression.substring(start, state.pos)
}

function compile(
  expression: string,
  context: CompilationContext
): ExpressionEvaluator {
  return evaluateInternal(expression, context).evaluator
}

function compileOperand(
  state: ParserState,
  operator: string
): ExpressionEvaluator {
  const operand = readUntilNextOperator(state.expression, state.pos, operator)
  state.pos += operand.length
  return compile(operand, state.context)
}

const endReachedBefore = (what: string) =>
  `Reached end of expression before finding ${what}`

function readWhitespace(state: ParserState) {
  if (!/\s/.test(readNext(state.expression, state.pos))) return false
  state.pos++
  return true
}

function readBooleanLiteral(state: ParserState) {
  const literal = ['true', 'false'].find((token) => startsWith(state, token))
  if (!literal) return false
  state.pos += literal.length
  state.evaluator = () => literal === 'true'
  return true
}

function readSymbol(state: ParserState) {
  const name = readWhile(state, LETTER)
  if (!name) return false
  state.symbol = name
  return true
}

// no support for arguments for now (not needed)
function readFunctionCall(state: ParserState) {
  if (!state.symbol || !startsWith(state, TOKEN_FUNCTION_CALL_START))
    return false
  state.pos++
  if (!startsWith(state, TOKEN_FUNCTION_CALL_END)) {
    return `Expected token '${TOKEN_FUNCTION_CALL_END}' at position ${state.pos}, got '${readNext(state.expression, state.pos)}' instead`
  }
  state.pos++
  state.evaluator = getFunctionEvaluator(state.symbol, state.context)
  state.symbol = null
  return true
}

const hasOwn = (target: object, key: string) =>
  Object.prototype.hasOwnProperty.call(target, key)

function readPropertyAccess(state: ParserState) {
  if (!state.symbol || !startsWith(state, TOKEN_PROPERTY_ACCESS)) return false
  state.pos++
  const property = readWhile(state, LETTER)
  if (!property) {
    return `Expected a property name after '${TOKEN_PROPERTY_ACCESS}' at position ${state.pos}, got '${readNext(state.expression, state.pos)}' instead`
  }
  const variable = state.symbol
  state.evaluator = ({ globals }) => {
    const target = hasOwn(globals, variable)
      ? (globals[variable] as Record<string, unknown>)
      : undefined
    return target && hasOwn(target, property) ? target[property] : undefined
  }
  state.symbol = null
  return true
}

// we have a symbol but did not do either function call or property access => error
function rejectLoneSymbol({ symbol, expression, pos }: ParserState) {
  return symbol
    ? `Expected a function call or property access after symbol '${symbol}' at position ${pos}, got '${readNext(expression, pos)}' instead`
    : false
}

function readGroup(state: ParserState) {
  if (!startsWith(state, TOKEN_GROUP_START)) return false
  state.pos++
  const group = readUntil(state.expression, state.pos, TOKEN_GROUP_END)
  if (group === null)
    return endReachedBefore(`expected token '${TOKEN_GROUP_END}'`)
  state.pos += group.length + 1
  state.evaluator = compile(group, state.context)
  return true
}

function readComparison(state: ParserState) {
  const operator = TOKEN_OPERATOR_LOGICAL.find((token) =>
    startsWith(state, token)
  )
  if (!operator) return false
  state.pos += operator.length
  const isEqual = operator === '=='
  const left = state.evaluator
  const right = compileOperand(state, operator)
  state.evaluator = (context) => (left(context) == right(context)) === isEqual
  return true
}

function readBooleanOperator(state: ParserState) {
  const operator = TOKEN_OPERATOR_BOOLEAN.find((token) =>
    startsWith(state, token)
  )
  if (!operator) return false
  state.pos += operator.length
  const left = state.evaluator
  const right = compileOperand(state, operator)
  state.evaluator =
    operator === '&&'
      ? (context) => Boolean(left(context) && right(context))
      : (context) => Boolean(left(context) || right(context))
  return true
}

function readNot(state: ParserState) {
  if (!startsWith(state, TOKEN_OPERATOR_NOT)) return false
  state.pos++
  const operand = compileOperand(state, TOKEN_OPERATOR_NOT)
  state.evaluator = (context) => !operand(context)
  return true
}

function readTernary(state: ParserState) {
  if (!startsWith(state, TOKEN_OPERATOR_TERNARY_FIRST)) return false
  state.pos++
  const ifTrueExpression = readUntil(
    state.expression,
    state.pos,
    TOKEN_OPERATOR_TERNARY_SECOND
  )
  if (ifTrueExpression === null)
    return endReachedBefore(`expected token '${TOKEN_OPERATOR_TERNARY_SECOND}'`)
  state.pos += ifTrueExpression.length + 1
  const condition = state.evaluator
  const ifTrue = compile(ifTrueExpression, state.context)
  const ifFalse = compileOperand(state, TOKEN_OPERATOR_TERNARY_FIRST)
  state.evaluator = (context) =>
    condition(context) ? ifTrue(context) : ifFalse(context)
  return true
}

function readStringLiteral(state: ParserState) {
  const quote = TOKEN_STRING_LITERAL.find((token) => startsWith(state, token))
  if (!quote) return false
  state.pos++
  const literal = readUntil(state.expression, state.pos, quote)
  if (literal === null)
    return endReachedBefore(
      `corresponding closing token ${quote} for string literal`
    )
  state.pos += literal.length + 1
  state.evaluator = () => literal
  return true
}

function readNumberLiteral(state: ParserState) {
  const literal = readWhile(state, DIGIT)
  if (!literal) return false
  const value = parseInt(literal, 10)
  state.evaluator = () => value
  return true
}

function rejectUnknown({ expression, pos }: ParserState) {
  return `Unexpected character '${readNext(expression, pos)}' at position ${pos}`
}

const PARSER_RULES: ParserRule[] = [
  readWhitespace,
  readBooleanLiteral,
  readSymbol,
  readFunctionCall,
  readPropertyAccess,
  rejectLoneSymbol,
  readGroup,
  readComparison,
  readBooleanOperator,
  readNot,
  readTernary,
  readStringLiteral,
  readNumberLiteral,
  rejectUnknown,
]

function applyRules(state: ParserState): boolean | string {
  for (const rule of PARSER_RULES) {
    const result = rule(state)
    if (result !== false) return result
  }
  return false
}

function evaluateInternal(
  expression: string,
  context: CompilationContext
): { evaluator: ExpressionEvaluator; errors: string[] } {
  const state: ParserState = {
    expression,
    pos: 0,
    symbol: null,
    evaluator: () => undefined,
    context,
  }
  while (state.pos < expression.length) {
    const result = applyRules(state)
    if (typeof result === 'string') {
      context.errors.push(result)
      break
    }
  }
  return { evaluator: state.evaluator, errors: context.errors }
}

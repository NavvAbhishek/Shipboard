import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Props<T extends string> = {
  id?: string
  label?: string // for screen readers, when there is no visible label
  value: T | ""
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  placeholder?: string
  className?: string
}

// A dropdown built from a list of options.
export function OptionSelect<T extends string>(props: Props<T>) {
  return (
    <Select
      value={props.value}
      onValueChange={(value) => props.onChange(value as T)}
    >
      <SelectTrigger
        id={props.id}
        aria-label={props.label}
        className={props.className}
      >
        <SelectValue placeholder={props.placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {props.options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

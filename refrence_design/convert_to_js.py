#!/usr/bin/env python3
import os
import re
import shutil

def convert_typescript_to_javascript(content):
    """Remove TypeScript syntax from code"""
    
    # Remove type imports
    content = re.sub(r'import\s+type\s+\{[^}]+\}\s+from\s+[\'"][^\'"]+[\'"];?\s*\n', '', content)
    content = re.sub(r'import\s+\{[^}]*type\s+[^}]*\}\s+from\s+[\'"][^\'"]+[\'"];?\s*', lambda m: m.group(0).replace('type ', ''), content)
    
    # Remove interface and type declarations
    content = re.sub(r'^\s*interface\s+\w+\s*\{[^}]*\}\s*\n', '', content, flags=re.MULTILINE)
    content = re.sub(r'^\s*type\s+\w+\s*=\s*[^;]+;\s*\n', '', content, flags=re.MULTILINE)
    content = re.sub(r'^\s*export\s+interface\s+\w+\s*\{[^}]*\}\s*\n', '', content, flags=re.MULTILINE)
    content = re.sub(r'^\s*export\s+type\s+\w+\s*=\s*[^;]+;\s*\n', '', content, flags=re.MULTILINE)
    
    # Remove type annotations from function parameters and returns
    content = re.sub(r':\s*React\.FC(<[^>]+>)?', '', content)
    content = re.sub(r':\s*FC(<[^>]+>)?', '', content)
    content = re.sub(r':\s*JSX\.Element', '', content)
    content = re.sub(r':\s*void', '', content)
    content = re.sub(r':\s*string\b', '', content)
    content = re.sub(r':\s*number\b', '', content)
    content = re.sub(r':\s*boolean\b', '', content)
    content = re.sub(r':\s*any\b', '', content)
    content = re.sub(r':\s*null\b', '', content)
    content = re.sub(r':\s*undefined\b', '', content)
    
    # Remove generics from hooks
    content = re.sub(r'useState<[^>]+>', 'useState', content)
    content = re.sub(r'useRef<[^>]+>', 'useRef', content)
    content = re.sub(r'useContext<[^>]+>', 'useContext', content)
    content = re.sub(r'useMemo<[^>]+>', 'useMemo', content)
    content = re.sub(r'useCallback<[^>]+>', 'useCallback', content)
    
    # Remove type assertions
    content = re.sub(r'\s+as\s+\w+(\[\])?', '', content)
    content = re.sub(r'<\w+>', '', content)
    
    # Remove const assertions
    content = re.sub(r'\s+as\s+const', '', content)
    
    # Clean up React.FC imports
    content = re.sub(r',\s*FC\s*,', ',', content)
    content = re.sub(r'\{\s*FC\s*,', '{', content)
    content = re.sub(r',\s*FC\s*\}', '}', content)
    content = re.sub(r'\{\s*FC\s*\}', '', content)
    
    # Remove empty import statements
    content = re.sub(r'import\s+\{\s*\}\s+from\s+[\'"][^\'"]+[\'"];?\s*\n', '', content)
    
    return content

def convert_file(filepath):
    """Convert a TypeScript file to JavaScript"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Convert TypeScript syntax to JavaScript
        js_content = convert_typescript_to_javascript(content)
        
        # Determine new filename
        if filepath.endswith('.tsx'):
            new_filepath = filepath[:-4] + '.jsx'
        elif filepath.endswith('.ts'):
            new_filepath = filepath[:-3] + '.js'
        else:
            return
        
        # Write converted content
        with open(new_filepath, 'w', encoding='utf-8') as f:
            f.write(js_content)
        
        # Remove old TypeScript file
        os.remove(filepath)
        print(f"Converted: {filepath} -> {new_filepath}")
        
    except Exception as e:
        print(f"Error converting {filepath}: {e}")

def main():
    """Main function to convert all TypeScript files"""
    src_dir = './src'
    
    # Find all .ts and .tsx files
    for root, dirs, files in os.walk(src_dir):
        # Skip node_modules and .next
        dirs[:] = [d for d in dirs if d not in ['node_modules', '.next']]
        
        for file in files:
            if file.endswith(('.ts', '.tsx')) and not file.endswith('.d.ts'):
                filepath = os.path.join(root, file)
                convert_file(filepath)
    
    # Remove .d.ts files
    for root, dirs, files in os.walk('.'):
        dirs[:] = [d for d in dirs if d not in ['node_modules', '.next']]
        for file in files:
            if file.endswith('.d.ts'):
                filepath = os.path.join(root, file)
                os.remove(filepath)
                print(f"Removed: {filepath}")
    
    # Remove tsconfig.json
    if os.path.exists('./tsconfig.json'):
        os.remove('./tsconfig.json')
        print("Removed: ./tsconfig.json")
    
    # Remove next.config.ts if it exists
    if os.path.exists('./next.config.ts'):
        os.remove('./next.config.ts')
        print("Removed: ./next.config.ts")
    
    print("\nConversion complete!")

if __name__ == '__main__':
    main()

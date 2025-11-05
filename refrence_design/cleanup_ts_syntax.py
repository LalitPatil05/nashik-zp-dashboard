#!/usr/bin/env python3
import os
import re

def clean_typescript_syntax(content):
    """More thorough removal of TypeScript syntax"""
    
    # Remove import type statements
    content = re.sub(r'import\s+type\s+React\s+from\s+[\'"]react[\'"];?\s*\n', '', content)
    content = re.sub(r'import\s+type\s+\{[^}]+\}\s+from\s+[\'"][^\'"]+[\'"];?\s*\n', '', content)
    
    # Remove interface declarations (more comprehensive)
    content = re.sub(r'^\s*interface\s+\w+\s*\{[^}]*\}\s*', '', content, flags=re.MULTILINE | re.DOTALL)
    content = re.sub(r'^\s*export\s+interface\s+\w+\s*\{[^}]*\}\s*', '', content, flags=re.MULTILINE | re.DOTALL)
    
    # Remove type declarations
    content = re.sub(r'^\s*type\s+\w+\s*=\s*\{[^}]*\};?\s*', '', content, flags=re.MULTILINE | re.DOTALL)
    content = re.sub(r'^\s*export\s+type\s+\w+\s*=\s*\{[^}]*\};?\s*', '', content, flags=re.MULTILINE | re.DOTALL)
    
    # Remove function parameter type annotations including object destructuring
    content = re.sub(r'\(([^)]+)\)\s*:\s*Readonly<\{[^}]+\}>', r'(\1)', content)
    content = re.sub(r'\{\s*children\s*\}:\s*\{[^}]+\}', '{ children }', content)
    content = re.sub(r'\{\s*children\s*\}:\s*Readonly<\{[^}]+\}>', '{ children }', content)
    
    # Remove React.ReactNode and similar type annotations
    content = re.sub(r':\s*React\.ReactNode', '', content)
    content = re.sub(r':\s*ReactNode', '', content)
    
    # Remove type assertions and 'as' keywords
    content = re.sub(r'\|\s*null', '', content)
    content = re.sub(r'\s+as\s+\w+', '', content)
    
    # Clean up empty lines (more than 2 consecutive empty lines)
    content = re.sub(r'\n\s*\n\s*\n+', '\n\n', content)
    
    return content

def process_file(filepath):
    """Process a single file to remove TypeScript syntax"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original_content = content
        cleaned_content = clean_typescript_syntax(content)
        
        if cleaned_content != original_content:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(cleaned_content)
            print(f"Cleaned: {filepath}")
            return True
        return False
    except Exception as e:
        print(f"Error processing {filepath}: {e}")
        return False

def main():
    """Main function"""
    src_dir = './src'
    cleaned_count = 0
    
    # Process all .js and .jsx files
    for root, dirs, files in os.walk(src_dir):
        dirs[:] = [d for d in dirs if d not in ['node_modules', '.next']]
        
        for file in files:
            if file.endswith(('.js', '.jsx')):
                filepath = os.path.join(root, file)
                if process_file(filepath):
                    cleaned_count += 1
    
    print(f"\nCleaned {cleaned_count} files")

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
import os
import re

def fix_return_statement(content):
    """Fix return statements with missing opening div"""
    # Pattern to find "return (\n    \n      <" and replace with "return (\n    <div>\n      <"
    pattern = r'return \(\s*\n\s*\n\s*(<[A-Z])'
    replacement = r'return (\n    <div>\n      \1'
    content = re.sub(pattern, replacement, content)
    return content

def process_file(filepath):
    """Process a single file"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original = content
        fixed = fix_return_statement(content)
        
        if fixed != original:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(fixed)
            print(f"Fixed: {filepath}")
            return True
        return False
    except Exception as e:
        print(f"Error: {filepath}: {e}")
        return False

def main():
    files_to_fix = [
        './src/app/(admin)/page.jsx',
        './src/app/(admin)/(others-pages)/calendar/page.jsx',
        './src/app/(admin)/(others-pages)/(tables)/basic-tables/page.jsx',
        './src/app/(admin)/(others-pages)/profile/page.jsx',
        './src/app/(admin)/(others-pages)/blank/page.jsx',
        './src/app/(admin)/(ui-elements)/modals/page.jsx',
        './src/app/(admin)/(ui-elements)/videos/page.jsx',
        './src/app/(admin)/(ui-elements)/badge/page.jsx',
        './src/app/(admin)/(ui-elements)/avatars/page.jsx',
        './src/app/(admin)/(ui-elements)/buttons/page.jsx',
        './src/app/(admin)/(ui-elements)/images/page.jsx',
        './src/app/(admin)/(ui-elements)/alerts/page.jsx',
        './src/app/(full-width-pages)/(error-pages)/error-404/page.jsx',
    ]
    
    fixed_count = 0
    for file in files_to_fix:
        if os.path.exists(file):
            if process_file(file):
                fixed_count += 1
    
    print(f"\nFixed {fixed_count} files")

if __name__ == '__main__':
    main()

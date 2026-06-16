import re

def main():
    file_path = 'public/index.html'
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Split the document into sections using regex based on the exact comments
    # The comments are like:   <!-- ===== SECTION_NAME ===== -->
    
    sections_names = [
        "NAV", "HERO", "PROBLEMS", "SOLUTIONS", "BENEFITS", 
        "ANALYSIS", "SCHEDULE", "METHODOLOGY", "CALCULATOR", "SIMULATOR", "FOOTER"
    ]
    
    # We will find the index of each section comment
    indices = {}
    for name in sections_names:
        marker = f"  <!-- ===== {name} ===== -->"
        idx = content.find(marker)
        if idx == -1:
            print(f"Cannot find {name}")
            return
        indices[name] = idx
    
    # The end of SIMULATOR is the start of FOOTER
    # Let's extract the exact blocks
    blocks = {}
    for i in range(len(sections_names)):
        name = sections_names[i]
        start = indices[name]
        if i + 1 < len(sections_names):
            end = indices[sections_names[i+1]]
        else:
            # For footer, we don't move it, it stays at the end
            # Actually, we are just moving the middle sections
            end = len(content)
        blocks[name] = content[start:end]
        
    # Now we reorder
    new_order = [
        "NAV",
        "HERO",
        "SIMULATOR",
        "CALCULATOR",
        "SCHEDULE",
        "PROBLEMS",
        "SOLUTIONS",
        "BENEFITS",
        "ANALYSIS",
        "METHODOLOGY",
        "FOOTER"
    ]
    
    new_content = ""
    # Add everything before NAV
    new_content += content[:indices["NAV"]]
    for name in new_order:
        new_content += blocks[name]
        
    # Reorder the nav links
    # Let's find the nav links block
    nav_links_start = new_content.find('<ul class="nav-links">')
    nav_links_end = new_content.find('</ul>', nav_links_start) + 5
    
    nav_ul = new_content[nav_links_start:nav_links_end]
    # Reorder the li elements
    # Current order: problems, solutions, benefits, analysis, schedule, methodology, calculator, simulator
    # New order: simulator, calculator, schedule, problems, solutions, benefits, analysis, methodology
    
    lis = re.findall(r'<li>.*?</li>', nav_ul)
    li_dict = {}
    for li in lis:
        if '#problems' in li: li_dict['PROBLEMS'] = li
        if '#solutions' in li: li_dict['SOLUTIONS'] = li
        if '#benefits' in li: li_dict['BENEFITS'] = li
        if '#analysis' in li: li_dict['ANALYSIS'] = li
        if '#schedule' in li: li_dict['SCHEDULE'] = li
        if '#methodology' in li: li_dict['METHODOLOGY'] = li
        if '#calculator' in li: li_dict['CALCULATOR'] = li
        if '#simulator' in li: li_dict['SIMULATOR'] = li
        
    new_nav_ul = '<ul class="nav-links">\n'
    for name in ["SIMULATOR", "CALCULATOR", "SCHEDULE", "PROBLEMS", "SOLUTIONS", "BENEFITS", "ANALYSIS", "METHODOLOGY"]:
        new_nav_ul += f"        {li_dict[name]}\n"
    new_nav_ul += '      </ul>'
    
    new_content = new_content[:nav_links_start] + new_nav_ul + new_content[nav_links_end:]

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
        
    print("Reordering successful.")

if __name__ == "__main__":
    main()
